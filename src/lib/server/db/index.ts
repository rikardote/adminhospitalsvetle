import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import { DATABASE_URL } from '$app/env/private';
import * as schema from './schema';

type AppDb = BetterSQLite3Database<typeof schema>;

let _db: AppDb | null = null;

function getDb(): AppDb {
	if (!_db) {
		const url = DATABASE_URL ?? process.env.DATABASE_URL ?? './local.db';
		const sqlite = new Database(url);
		sqlite.pragma('journal_mode = WAL');
		sqlite.pragma('foreign_keys = ON');
		_db = drizzle(sqlite, { schema });
	}
	return _db;
}

export const db: AppDb = new Proxy({} as AppDb, {
	get(_target, prop, receiver) {
		const instance = getDb();
		const value = Reflect.get(instance, prop, receiver);
		return typeof value === 'function' ? value.bind(instance) : value;
	}
});
