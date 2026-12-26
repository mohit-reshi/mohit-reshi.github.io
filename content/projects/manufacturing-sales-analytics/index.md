---
slug: manufacturing-sales-analytics
title: "Manufacturing Sales Analytics"
kind: report
group: portfolio
client_label: null
summary: "Manufacturing sales analytics on a medallion Lakehouse with a DirectLake model, 37 measures, bookmark navigation and Git version control."
brief:
  problem: "Orders, quotas and customer details sit in three places, and the totals do not agree."
  built: "A seven-page DirectLake report with a rep drillthrough page, dynamic titles and one visual that switches between metrics."
  result: "One page answers whether the business is ahead of last year and budget, with no refresh window."
role: "Power BI & Fabric developer"
year: 2026
tools: [Microsoft Fabric, PySpark, DirectLake, DAX, Git]
tags: [power-bi, fabric, directlake, dax, time-intelligence, manufacturing]
featured: true
order: 10
draft: false
status: live
media: { cover: media/cover.webp, poster: media/poster.webp, video: media/video.mp4 }
links: {}
live_lab: { enabled: true, report_key: portfolio-manufacturing }
featured_measures: ["Revenue YOY %", "Revenue YTD", "Selected Metric"]
model_doc: /content/generated/manufacturing-sales-analytics.model.json
---

## Problem

Sales leadership at a manufacturer needs to see, in one glance, whether the business is ahead of last year and ahead of budget, and then reach reps, customers and products without opening a second report.
In practice the numbers sit in three places: orders in the ERP, quotas in spreadsheets and customer details elsewhere. Each report answers one question, the totals differ by a few percent, and the weekly sales meeting starts with a debate about which one to believe.
The data arrived as raw operational extracts, so the first job was to make it trustworthy before making it pretty.

## Data model

A medallion pipeline in Microsoft Fabric (bronze, silver, gold, written in PySpark) lands four gold Lakehouse tables: a sales summary, customers, reps, and budget vs actuals.
The semantic model reads them in **DirectLake**, so there is no scheduled import to wait for. It is deliberately small: 7 tables and 3 relationships, because the Lakehouse already did the aggregation.
Only the sales summary connects to the rep, customer and date tables; the other gold tables stay unrelated and are queried through measures.
The load behind it, with its seeded data, validation gates and pipeline, is written up in [Manufacturing Medallion Pipeline](/work/manufacturing-medallion-pipeline/).

The model view shows the gold tables, a date table, a measures table and the metric selector table.

![Model view](screen:1)

## Report

Seven pages with a drillthrough page for rep detail and 20 bookmarks that drive in-report navigation. Page titles are measures (seven dynamic titles), so a headline always matches the current selection.
An executive summary card is built from a single HTML measure with threshold-based colours. A disconnected metric selector lets one visual switch between measures instead of needing a visual per metric.

### Page by page

1. **Executive Summary** answers whether sales are ahead of last year, with headline cards, a colour-coded summary sentence and the leading products.
2. **Channel Performance** answers how each sales channel is doing against last year and against budget, with a selector that switches the metric.
3. **Product Analysis** answers which products and categories drive revenue and margin, and where returns are high.
4. **Customer Analysis** answers how many customers are new, reactivated, lapsed or rolling active, and whether the base is growing.
5. **Rep Performance** answers how reps compare on revenue, transactions and budget, and opens the rep detail page.
6. **Trend Analysis** answers how revenue is moving over time, with month, quarter, year to date and trailing twelve month views and a waterfall.
7. **Rep Detail** is a hidden drillthrough page that shows one rep's revenue, channel and product mix against last year and budget.

The 20 bookmarks are a navigation open and closed pair for each of the seven pages, four period switches (month, quarter, year to date, trailing twelve months) and two product views (top five and all).

## Under the hood

37 measures in 10 display folders. The time-intelligence set covers MTD, QTD, YTD, last year, year-over-year percentage and trailing twelve months, plus rolling-window customer segments (new, reactivated, lapsed, rolling active).
Budget vs actuals reports variance in basis points. The metric selector is `SWITCH` over `SELECTEDVALUE`; the executive summary uses `VAR` blocks. The project is version controlled in Git.
Pick a measure below to read its DAX.

## Outcome

One page now answers the "ahead of last year and budget?" question on its own, and the report reads straight from the Lakehouse without a refresh window.
