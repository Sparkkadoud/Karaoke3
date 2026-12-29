import { index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const musicGenres = pgTable('music_genres', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameKey: text('name_key').notNull().unique(),
});

export const adminSessions = pgTable('admin_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, table => [index('admin_sessions_expires_at_idx').on(table.expiresAt)]);
