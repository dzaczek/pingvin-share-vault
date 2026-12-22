CREATE TABLE "S31Policy" (
    "id" INTEGER NOT NULL PRIMARY KEY,
    "marker" TEXT NOT NULL,
    "settings" TEXT NOT NULL
);
CREATE TABLE "S31Event" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "address" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "until" DATETIME
);
CREATE INDEX "S31Event_at_idx" ON "S31Event"("at");
CREATE INDEX "S31Event_until_idx" ON "S31Event"("until");
