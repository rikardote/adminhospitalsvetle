CREATE TABLE `incident_updates` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`incident_id` bigint unsigned NOT NULL,
	`update_text` text NOT NULL,
	`obstacles` text,
	`support_requested` text,
	`responsible_area_id` bigint unsigned,
	`commitment_date` date,
	`previous_status` enum('nueva','en_revision','en_proceso','en_espera_info','en_espera_apoyo','resuelta','cerrada'),
	`new_status` enum('nueva','en_revision','en_proceso','en_espera_info','en_espera_apoyo','resuelta','cerrada'),
	`created_by` bigint unsigned NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `incident_updates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `incidents` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`hospital_id` bigint unsigned NOT NULL,
	`category_id` bigint unsigned NOT NULL,
	`incident_type_id` bigint unsigned NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text NOT NULL,
	`risk_level` enum('bajo','medio','alto','critico') NOT NULL DEFAULT 'medio',
	`operational_impact` text,
	`initial_actions` text,
	`requires_support` boolean NOT NULL DEFAULT false,
	`status` enum('nueva','en_revision','en_proceso','en_espera_info','en_espera_apoyo','resuelta','cerrada') NOT NULL DEFAULT 'nueva',
	`reviewed_by_admin_at` timestamp,
	`reviewed_by_admin_id` bigint unsigned,
	`resolution_summary` text,
	`resolution_result` text,
	`resolved_at` timestamp,
	`closed_by` bigint unsigned,
	`closed_at` timestamp,
	`deleted_by` bigint unsigned,
	`deleted_at` timestamp,
	`created_by` bigint unsigned NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `incidents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `incident_updates` ADD CONSTRAINT `incident_updates_incident_id_incidents_id_fk` FOREIGN KEY (`incident_id`) REFERENCES `incidents`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incident_updates` ADD CONSTRAINT `incident_updates_responsible_area_id_responsible_areas_id_fk` FOREIGN KEY (`responsible_area_id`) REFERENCES `responsible_areas`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incident_updates` ADD CONSTRAINT `incident_updates_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_hospital_id_hospitals_id_fk` FOREIGN KEY (`hospital_id`) REFERENCES `hospitals`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_incident_type_id_incident_types_id_fk` FOREIGN KEY (`incident_type_id`) REFERENCES `incident_types`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_reviewed_by_admin_id_users_id_fk` FOREIGN KEY (`reviewed_by_admin_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_closed_by_users_id_fk` FOREIGN KEY (`closed_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_deleted_by_users_id_fk` FOREIGN KEY (`deleted_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_incident_updates_incident` ON `incident_updates` (`incident_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_incidents_hospital` ON `incidents` (`hospital_id`);--> statement-breakpoint
CREATE INDEX `idx_incidents_status` ON `incidents` (`status`);--> statement-breakpoint
CREATE INDEX `idx_incidents_risk` ON `incidents` (`risk_level`);--> statement-breakpoint
CREATE INDEX `idx_incidents_deleted` ON `incidents` (`deleted_at`);--> statement-breakpoint
CREATE INDEX `idx_incidents_created` ON `incidents` (`created_at`);