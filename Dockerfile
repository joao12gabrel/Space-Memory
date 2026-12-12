FROM python:3.12-slim
WORKDIR /app
COPY server ./server
COPY web ./web
COPY data ./data
ENV PORT=8000
EXPOSE 8000
CMD ["python", "server/app.py"]
