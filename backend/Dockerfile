FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN useradd --create-home --uid 10001 aura
COPY --chown=aura:aura . .
RUN mkdir -p uploads/products instance backups && chown -R aura:aura /app
USER aura
EXPOSE 5000
CMD ["waitress-serve", "--listen=0.0.0.0:5000", "--threads=8", "--call", "app:create_app"]
