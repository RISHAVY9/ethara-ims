# ─── Base image ───────────────────────────────────────────────────────────────
# Use the official slim Python 3.11 image to minimise the final image size
# while still having all the system libraries needed to compile psycopg2.
FROM python:3.11-slim

# ─── Working directory ────────────────────────────────────────────────────────
WORKDIR /app

# ─── System dependencies ──────────────────────────────────────────────────────
# gcc     – required to compile any C-extension Python packages
# libpq-dev – PostgreSQL client headers required by psycopg2
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# ─── Non-root user ────────────────────────────────────────────────────────────
# Running as a non-root user is a Docker security best practice.
RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser

# ─── Python dependencies ──────────────────────────────────────────────────────
# Copy only requirements first to leverage Docker layer caching: the
# pip install layer is only rebuilt when requirements.txt changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ─── Application source ───────────────────────────────────────────────────────
COPY . .

# Transfer ownership so the non-root user can read all application files
RUN chown -R appuser:appgroup /app

# Switch to non-root user for runtime
USER appuser

# ─── Network ──────────────────────────────────────────────────────────────────
EXPOSE 8000

# ─── Entrypoint ───────────────────────────────────────────────────────────────
# --host 0.0.0.0 binds to all interfaces so the container port is reachable.
# Remove --reload in production (it is off by default when no flag is given).
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
