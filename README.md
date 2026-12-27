# Safety Check-in

Alerts a trusted contact on Telegram when you miss a check-in or press SOS.

## Parts
- `main.py`: FastAPI server (start trip, SOS, I'm safe)
- `worker.py`: checks every 10 seconds and sends alerts
- `static/index.html`: phone screen
- PostgreSQL: stores users, contacts, trips, alerts

## Setup (Windows PowerShell)
1. Create a PostgreSQL database `safety_app` and run `schema.sql`.
   If you already have the tables, run only `upgrade.sql`.
2. For a new database, add yourself and a contact:

        INSERT INTO users (name) VALUES ('Your name');
        INSERT INTO contacts (user_id, name, telegram_chat_id) VALUES (1, 'Friend', 123456789);

3. Install:

        python -m venv venv
        venv\Scripts\python -m pip install -r requirements.txt

4. Window 1 (server):

        $env:DB_PASSWORD="your_password"
        venv\Scripts\python -m uvicorn main:app --reload

5. Window 2 (worker):

        $env:DB_PASSWORD="your_password"
        $env:TELEGRAM_TOKEN="your_token"
        venv\Scripts\python worker.py

Open http://127.0.0.1:8000

## Limitations
- No login yet: do not put this on the public internet.
- An alert can repeat if the worker crashes just after sending, or if two workers run.
- Not a replacement for calling 112.
