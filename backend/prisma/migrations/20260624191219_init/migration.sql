/*
  Warnings:

  - You are about to drop the column `action` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `amountInvested` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `emotionalState` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `entryDate` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `entryPrice` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `exitDate` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `exitPrice` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `percentageGain` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `quantity` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `riskRewardRatio` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `stopLoss` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `takeProfit` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the column `tradeType` on the `Trade` table. All the data in the column will be lost.
  - You are about to drop the `BrokerAccount` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `bias` to the `Trade` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TradeBias" AS ENUM ('BULLISH', 'BEARISH', 'NEUTRAL');

-- CreateEnum
CREATE TYPE "TradeResult" AS ENUM ('WIN', 'LOSS', 'BREAKEVEN');

-- CreateEnum
CREATE TYPE "InsightType" AS ENUM ('PERFORMANCE', 'EMOTIONAL', 'STRATEGY', 'RISK', 'MARKET');

-- CreateEnum
CREATE TYPE "InsightSeverity" AS ENUM ('INFO', 'WARNING', 'CRITICAL');

-- DropForeignKey
ALTER TABLE "BrokerAccount" DROP CONSTRAINT "BrokerAccount_userId_fkey";

-- AlterTable
ALTER TABLE "Trade" DROP COLUMN "action",
DROP COLUMN "amountInvested",
DROP COLUMN "emotionalState",
DROP COLUMN "entryDate",
DROP COLUMN "entryPrice",
DROP COLUMN "exitDate",
DROP COLUMN "exitPrice",
DROP COLUMN "notes",
DROP COLUMN "percentageGain",
DROP COLUMN "quantity",
DROP COLUMN "riskRewardRatio",
DROP COLUMN "status",
DROP COLUMN "stopLoss",
DROP COLUMN "takeProfit",
DROP COLUMN "tradeType",
ADD COLUMN     "bias" "TradeBias" NOT NULL,
ADD COLUMN     "comment" TEXT,
ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "emotions" TEXT[],
ADD COLUMN     "entryPoint" TEXT,
ADD COLUMN     "riskReward" TEXT,
ADD COLUMN     "setups" TEXT[],
ADD COLUMN     "timeframes" TEXT[],
ADD COLUMN     "tradeDuration" TEXT,
ADD COLUMN     "winLoss" "TradeResult";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "otp" TEXT,
ADD COLUMN     "otpExpiresAt" TIMESTAMP(3);

-- DropTable
DROP TABLE "BrokerAccount";

-- CreateTable
CREATE TABLE "TradeReview" (
    "id" TEXT NOT NULL,
    "tradeId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "reflection" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TradeReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIInsight" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "InsightType" NOT NULL,
    "severity" "InsightSeverity" NOT NULL DEFAULT 'INFO',
    "title" TEXT NOT NULL,
    "finding" TEXT NOT NULL,
    "recommendation" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIInsight_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "TradeReview" ADD CONSTRAINT "TradeReview_tradeId_fkey" FOREIGN KEY ("tradeId") REFERENCES "Trade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIInsight" ADD CONSTRAINT "AIInsight_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
