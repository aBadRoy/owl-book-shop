FROM node:18-alpine

WORKDIR /app

RUN apk add --no-cache mysql-client

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
