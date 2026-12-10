import { createApp } from './app';
import { createDatabase } from './config/database';
import { env } from './config/env';

const db = createDatabase(env.databasePath);
const app = createApp(db);

app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
});
