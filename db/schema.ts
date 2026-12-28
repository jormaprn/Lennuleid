import {sqliteTable,text} from "drizzle-orm/sqlite-core"; export const checks=sqliteTable("checks",{id:text("id").primaryKey(),body:text("body").notNull()});
