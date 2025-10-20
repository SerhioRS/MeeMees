const db = db.getSiblingDB('meemee');

db.users.createIndex({ "telegramId": 1 }, { unique: true });
db.generations.createIndex({ "userId": 1, "createdAt": -1 });
db.payments.createIndex({ "userId": 1, "createdAt": -1 });
db.payments.createIndex({ "status": 1 });

console.log('MongoDB initialized for MeeMee');