CREATE TABLE `feedback` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ticket_id` text NOT NULL,
	`rating` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`company` text NOT NULL,
	`priority` text NOT NULL,
	`category` text NOT NULL,
	`confidence` integer NOT NULL,
	`description` text NOT NULL,
	`impact` text NOT NULL,
	`status` text DEFAULT 'Open' NOT NULL,
	`source_id` text NOT NULL,
	`source_title` text NOT NULL,
	`sentiment` text NOT NULL,
	`steps` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
