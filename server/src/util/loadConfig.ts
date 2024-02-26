import * as fs from 'fs';
export const loadMongoURL = () => {
  const mongoUrl =
    process.env['MONGO_URL'] ||
    JSON.parse(fs.readFileSync('config.json', 'utf-8')).mongo;
  console.log('mongoUrl', mongoUrl);
  return mongoUrl;
};
