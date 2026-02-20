CREATE TABLE `assessmentQuestions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`module` varchar(100) NOT NULL,
	`question` text NOT NULL,
	`alternativeA` text NOT NULL,
	`alternativeB` text NOT NULL,
	`alternativeC` text NOT NULL,
	`alternativeD` text NOT NULL,
	`correctAnswer` varchar(1) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `assessmentQuestions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `courseModules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`content` text NOT NULL,
	`order` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `courseModules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `participantAnswers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`participantId` int NOT NULL,
	`questionId` int NOT NULL,
	`selectedAnswer` varchar(1) NOT NULL,
	`isCorrect` boolean NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `participantAnswers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `participants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(320),
	`completedModules` int NOT NULL DEFAULT 0,
	`assessmentScore` int,
	`assessmentPassed` boolean NOT NULL DEFAULT false,
	`certificateIssued` boolean NOT NULL DEFAULT false,
	`certificateIssuedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `participants_id` PRIMARY KEY(`id`),
	CONSTRAINT `participants_sessionId_unique` UNIQUE(`sessionId`)
);
--> statement-breakpoint
CREATE TABLE `supervisorSessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`supervisorId` int NOT NULL,
	`sessionToken` varchar(256) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `supervisorSessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `supervisorSessions_sessionToken_unique` UNIQUE(`sessionToken`)
);
