---
slug: cancellation-reinstatement-analytics
title: "Cancellation & Reinstatement Analytics"
kind: report
group: portfolio
client_label: "a real-world group insurance problem, rebuilt on synthetic data"
summary: "Cancellation and reinstatement analytics with date-basis toggles, inactive relationships, dynamic alt text and broker row-level security."
brief:
  problem: "A cancellation can be counted by the date it was recorded or the date cover ended. Mixing the two misleads readers."
  built: "A DirectLake report with five visible pages, and toggles that switch the date basis, count mode and metric."
  result: "One model answers both date questions, and each broker sees only their own cases."
role: "Power BI & Fabric developer"
year: 2026
tools: [Microsoft Fabric, DirectLake, DAX]
tags: [power-bi, fabric, directlake, rls, dax, userelationship, insurance]
featured: true
order: 20
draft: false
status: live
media: { cover: media/cover.webp, poster: media/poster.webp, video: media/video.mp4 }
links: {}
live_lab: { enabled: true, report_key: portfolio-cancellation }
featured_measures: ["Metric YoY %", "Selected Metric", "KPI Card Title"]
model_doc: /content/generated/cancellation-reinstatement-analytics.model.json
---

## Problem

Group insurance carriers, and the brokers who place the business, lose groups all the time, and some of them come back. Employers stop paying premium, move to another carrier or change plans at renewal. Some are reinstated after a grace period or once the missed payment is made good.
Leadership asks two plain questions: how many cases did we lose, and how many did we win back? The answer changes with the date you count by. A cancellation can be counted on the day the record was made or on the day cover actually ended, and a retroactive cancellation moves between months depending on which one you pick.
Both views are correct, and mixing them up is the most common way these reports mislead. It gets harder when a reinstatement has to be netted against the cancellation it reverses.
Brokers add a second problem. Each broker should see only their own book, while a sales manager needs the whole picture from the same report.
This project is a rebuild of that real-world problem on synthetic data.

## Data model

Gold Lakehouse tables in DirectLake: one wide fact table (70 columns) with date, tenure and broker dimensions. 10 tables and 45 measures, all in a single measure table organised by purpose.
The pipeline that builds those tables, including the planted defects and the reconciliations, is written up in [Cancellation Lakehouse Rebuild](/work/cancellation-lakehouse-rebuild/).
Two relationships to the date table are inactive (termination date and termination tenure). They are switched on inside measures, so the same measure can answer by history date or termination date.

## Report

Seven pages: five visible pages, one hidden drillthrough page and one hidden tooltip page, with five reset bookmarks. A date-basis toggle, a count mode, a calendar view and a metric choice let one page serve many questions.
The toggles are measures, not extra visuals, so bookmarks can flip views and the layout stays simple. Alt text is generated from the current selection so a screen reader hears what the chart is showing now.

### Page by page

1. **Attrition Snapshot** answers how many cases cancelled in the chosen period and how they split by reason, product, case size and state. It is filtered to cancellations.
2. **Recovery Snapshot** answers the same questions for reinstatements, so recovered cases can be read next to lost ones.
3. **Attrition Trend** answers whether cancellations are rising or falling over time, with a prior-year comparison and a calendar grain that can be switched between week, month, quarter and year.
4. **Recovery Trend** answers the same trend question for reinstatements.
5. **Non-Payment Watch** answers how many non-payment cancellations come back, by showing cancellations, reinstatements and the share reinstated together.
6. **Policy Drill-through** is a hidden page that lists the policies behind a chosen product, reason, case size or tenure band.
7. **TT_Metrics** is a hidden tooltip page that shows cases, lives and premium together on hover, so a reader can compare them without changing the metric toggle.

The five bookmarks reset the filters on each of the five visible pages.

## Under the hood

`USERELATIONSHIP` inside a date-basis toggle read by `SELECTEDVALUE` and `SWITCH` over four disconnected parameter tables. 14 alt-text measures keep accessibility text in step with the filters.
Measures sit in underscore-prefixed folders by purpose: base, toggle, labels, period, class and alt text.
Row-level security is a single dynamic Broker role: the signed-in email is matched to a broker mapping table, so each broker sees only their own cases.
Pick a measure below to read its DAX.

## Outcome

One model answers history-date and termination-date questions without duplicating logic, brokers are limited to their own cases by a single role, and the report is readable with assistive technology.
