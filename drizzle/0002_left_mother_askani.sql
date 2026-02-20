CREATE TABLE `supervisors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(320) NOT NULL,
	`accessToken` varchar(256) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `supervisors_id` PRIMARY KEY(`id`),
	CONSTRAINT `supervisors_email_unique` UNIQUE(`email`),
	CONSTRAINT `supervisors_accessToken_unique` UNIQUE(`accessToken`)
);
