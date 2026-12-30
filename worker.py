import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

import psycopg

from db import connect


LIVE_SECONDS = 3600  # Telegram keeps the pin live for one hour


def telegram(method, **params):
    token = os.environ["TELEGRAM_TOKEN"]
    data = urllib.parse.urlencode(params).encode()
    url = f"https://api.telegram.org/bot{token}/{method}"
    with urllib.request.urlopen(url, data=data, timeout=10) as response:
        return json.load(response)["result"]


def send(chat_id, text):
    telegram("sendMessage", chat_id=chat_id, text=text)


def check():
    with connect(autocommit=True) as conn:  # save each change immediately
        conn.execute(
            "UPDATE trips SET status = 'overdue' "
            "WHERE status = 'active' AND expected_at < now()"
        )
        conn.execute(
            "INSERT INTO alerts (trip_id, contact_id) "
            "SELECT t.id, c.id FROM trips t "
            "JOIN contacts c ON c.user_id = t.user_id "
            "WHERE t.status = 'overdue' "
            "ON CONFLICT (trip_id, contact_id) DO NOTHING"
        )
        pending = conn.execute(
            "SELECT a.id, t.id, t.destination, u.name, c.telegram_chat_id, t.is_sos, "
            "t.lat, t.lng, t.accuracy "
            "FROM alerts a "
            "JOIN trips t ON t.id = a.trip_id "
            "JOIN users u ON u.id = t.user_id "
            "JOIN contacts c ON c.id = a.contact_id "
            "WHERE a.sent_at IS NULL AND t.status IN ('overdue', 'alerted')"
        ).fetchall()

        for alert_id, trip_id, destination, name, chat_id, is_sos, lat, lng, accuracy in pending:
            conn.execute(
                "UPDATE alerts SET attempts = attempts + 1 WHERE id = %s",
                (alert_id,),
            )
            if is_sos:
                text = f"SOS: {name} needs help. Please call them now."
            else:
                text = (f"{name} has not checked in from the trip to "
                        f"{destination}. Please call them.")
            if lat is not None and lng is not None:
                text += f"\nLast known location: https://maps.google.com/?q={lat},{lng}"
                if accuracy is not None:
                    text += f" (accurate to about {accuracy:.0f} m)"
            try:
                send(chat_id, text)
            except OSError as error:
                print(f"Send failed, will retry: {error}", flush=True)
                continue
            conn.execute(
                "UPDATE alerts SET sent_at = now() WHERE id = %s", (alert_id,)
            )
            conn.execute(
                "UPDATE trips SET status = 'alerted' "
                "WHERE id = %s AND status = 'overdue'",
                (trip_id,),
            )
            print(f"Alert sent for trip {trip_id}", flush=True)


def notify_safe():
    with connect(autocommit=True) as conn:
        rows = conn.execute(
            "SELECT a.id, u.name, c.telegram_chat_id "
            "FROM alerts a "
            "JOIN trips t ON t.id = a.trip_id "
            "JOIN users u ON u.id = t.user_id "
            "JOIN contacts c ON c.id = a.contact_id "
            "WHERE t.status = 'safe' AND a.sent_at IS NOT NULL "
            "AND a.safe_sent_at IS NULL"
        ).fetchall()

        for alert_id, name, chat_id in rows:
            try:
                send(chat_id, f"{name} tapped I'm safe.")
            except OSError as error:
                print(f"Send failed, will retry: {error}", flush=True)
                continue
            conn.execute(
                "UPDATE alerts SET safe_sent_at = now() WHERE id = %s", (alert_id,)
            )
            print("Safe message sent", flush=True)


def live_location():
    with connect(autocommit=True) as conn:
        rows = conn.execute(
            "SELECT a.id, c.telegram_chat_id, t.status, t.lat, t.lng, "
            "t.location_updated_at, a.live_message_id, a.live_pushed_at "
            "FROM alerts a "
            "JOIN trips t ON t.id = a.trip_id "
            "JOIN contacts c ON c.id = a.contact_id "
            "WHERE t.is_sos AND a.sent_at IS NOT NULL AND t.lat IS NOT NULL "
            "AND NOT a.live_stopped "
            "AND a.sent_at > now() - make_interval(secs => %s)",
            (LIVE_SECONDS,),
        ).fetchall()

        for alert_id, chat_id, status, lat, lng, updated, message_id, pushed in rows:
            try:
                if status == "safe":
                    if message_id is not None:
                        telegram("stopMessageLiveLocation",
                                 chat_id=chat_id, message_id=message_id)
                    conn.execute(
                        "UPDATE alerts SET live_stopped = true WHERE id = %s",
                        (alert_id,),
                    )
                elif message_id is None:
                    result = telegram("sendLocation", chat_id=chat_id, latitude=lat,
                                      longitude=lng, live_period=LIVE_SECONDS)
                    conn.execute(
                        "UPDATE alerts SET live_message_id = %s, live_pushed_at = %s "
                        "WHERE id = %s",
                        (result["message_id"], updated, alert_id),
                    )
                    print("Live location started", flush=True)
                elif updated is not None and (pushed is None or updated > pushed):
                    try:
                        telegram("editMessageLiveLocation", chat_id=chat_id,
                                 message_id=message_id, latitude=lat, longitude=lng)
                        print("Live location updated", flush=True)
                    except urllib.error.HTTPError as error:
                        if error.code != 400:  # 400: unchanged or expired
                            raise
                    conn.execute(
                        "UPDATE alerts SET live_pushed_at = %s WHERE id = %s",
                        (updated, alert_id),
                    )
            except OSError as error:
                print(f"Live location failed, will retry: {error}", flush=True)


if __name__ == "__main__":
    os.environ["TELEGRAM_TOKEN"]  # stop at once if the token is missing
    print("Worker started", flush=True)
    while True:
        try:
            check()
            notify_safe()
            live_location()
        except psycopg.OperationalError as error:
            print(f"Database unavailable, will retry: {error}", flush=True)
        time.sleep(2)
