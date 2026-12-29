FROM node:24-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server ./server
COPY shared ./shared
ENV PORT=8787 PULSE_DATEN=/daten PULSE_PROXY=1 PULSE_BESITZER=s5xq PULSE_OWNER=Strafex6312 NODE_OPTIONS=--max-old-space-size=160
EXPOSE 8787
# Der Speicher gehoert am Anfang root. Erst freigeben, dann ohne besondere Rechte starten.
CMD ["sh", "-c", "mkdir -p /daten && chown -R node /daten && exec su node -s /bin/sh -c 'exec node server/pulse-server.js'"]
