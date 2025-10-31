CREATE TABLE `analytics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clipId` int NOT NULL,
	`platform` enum('youtube','tiktok','instagram') NOT NULL,
	`date` timestamp NOT NULL,
	`views` int DEFAULT 0,
	`likes` int DEFAULT 0,
	`shares` int DEFAULT 0,
	`comments` int DEFAULT 0,
	`watchTime` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `analytics_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `brandTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`primaryColor` varchar(7) DEFAULT '#000000',
	`secondaryColor` varchar(7) DEFAULT '#FFFFFF',
	`fontFamily` varchar(100) DEFAULT 'Arial',
	`logoUrl` varchar(2048),
	`introVideoUrl` varchar(2048),
	`outroVideoUrl` varchar(2048),
	`watermarkText` varchar(100),
	`isDefault` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `brandTemplates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `clipPublications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clipId` int NOT NULL,
	`platform` enum('youtube','tiktok','instagram') NOT NULL,
	`platformVideoId` varchar(255),
	`scheduledAt` timestamp,
	`publishedAt` timestamp,
	`status` enum('scheduled','published','failed') NOT NULL DEFAULT 'scheduled',
	`views` int DEFAULT 0,
	`likes` int DEFAULT 0,
	`shares` int DEFAULT 0,
	`comments` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clipPublications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `clips` (
	`id` int AUTO_INCREMENT NOT NULL,
	`videoId` int NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`startTime` int NOT NULL,
	`duration` int NOT NULL,
	`format` enum('vertical','square','horizontal') NOT NULL DEFAULT 'vertical',
	`s3Key` varchar(512),
	`s3Url` varchar(2048),
	`thumbnailUrl` varchar(2048),
	`subtitlesUrl` varchar(2048),
	`processingStatus` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`publishStatus` enum('draft','scheduled','published','failed') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clips_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `processingJobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`videoId` int,
	`clipId` int,
	`jobType` enum('transcription','cutting','subtitles','narration','publishing') NOT NULL,
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`progress` int DEFAULT 0,
	`errorMessage` text,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `processingJobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `socialMediaCredentials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`platform` enum('youtube','tiktok','instagram') NOT NULL,
	`accessToken` text NOT NULL,
	`refreshToken` text,
	`expiresAt` timestamp,
	`channelId` varchar(255),
	`channelName` varchar(255),
	`isConnected` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `socialMediaCredentials_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `videos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`sourceUrl` varchar(2048),
	`s3Key` varchar(512) NOT NULL,
	`s3Url` varchar(2048) NOT NULL,
	`duration` int,
	`transcription` text,
	`transcriptionStatus` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`processingStatus` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `videos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','admin','editor','viewer') NOT NULL DEFAULT 'user';--> statement-breakpoint
ALTER TABLE `users` ADD `plan` enum('free','starter','pro','enterprise') DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `monthlyMinutesUsed` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `monthlyMinutesLimit` int DEFAULT 60 NOT NULL;