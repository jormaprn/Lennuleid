CREATE TABLE `traffic` (
	`day` text NOT NULL,
	`event` text NOT NULL,
	`label` text NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`day`, `event`, `label`)
);
