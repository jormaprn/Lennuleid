import {sqliteTable,text} from "drizzle-orm/sqlite-core"; export const checks=sqliteTable("checks",{id:text("id").primaryKey(),body:text("body").notNull()});

import {integer,primaryKey} from 'drizzle-orm/sqlite-core'
export const traffic=sqliteTable('traffic',{
 day:text('day').notNull(),
 event:text('event').notNull(),
 label:text('label').notNull(),
 count:integer('count').notNull()
},t=>[primaryKey({columns:[t.day,t.event,t.label]})])
