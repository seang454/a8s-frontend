#!/usr/bin/env bash

set -e

APP_NAME="autonomous-nextjs"
PORT=3000

echo "📦 Building Docker image..."
docker build -t $APP_NAME .

echo "🐳 Running container..."
docker run -p $PORT:$PORT $APP_NAME
