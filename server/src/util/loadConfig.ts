import * as fs from 'fs';
export const loadMongoURL = () => {
  return process.env["MONGO_URL"] || JSON.parse(fs.readFileSync("config.json", "utf-8")).mongo;
}