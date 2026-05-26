-- CreateIndex
CREATE INDEX "DayPower_createdByUserId_idx" ON "DayPower"("createdByUserId");

-- CreateIndex
CREATE INDEX "DayReportHistory_dayReportId_idx" ON "DayReportHistory"("dayReportId");

-- CreateIndex
CREATE INDEX "DayRevise_dayPowerId_idx" ON "DayRevise"("dayPowerId");

-- CreateIndex
CREATE INDEX "MonthPower_createdByUserId_idx" ON "MonthPower"("createdByUserId");

-- CreateIndex
CREATE INDEX "MonthRevise_monthPowerId_idx" ON "MonthRevise"("monthPowerId");

-- CreateIndex
CREATE INDEX "Power_companyId_idx" ON "Power"("companyId");

-- CreateIndex
CREATE INDEX "User_companyId_idx" ON "User"("companyId");

-- CreateIndex
CREATE INDEX "User_roleId_idx" ON "User"("roleId");

-- CreateIndex
CREATE INDEX "UserPower_powerId_idx" ON "UserPower"("powerId");

-- CreateIndex
CREATE INDEX "WeekPower_createdByUserId_idx" ON "WeekPower"("createdByUserId");

-- CreateIndex
CREATE INDEX "WeekRevise_weekPowerId_idx" ON "WeekRevise"("weekPowerId");

-- CreateIndex
CREATE INDEX "YearPower_createdByUserId_idx" ON "YearPower"("createdByUserId");

-- CreateIndex
CREATE INDEX "YearRevise_yearPowerId_idx" ON "YearRevise"("yearPowerId");
