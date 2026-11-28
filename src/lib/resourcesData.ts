export const MESSY_ECOMMERCE_CSV = `Order_ID,Order_Date,Customer_Name,Customer_Email,Category,Product,Units_Sold,Unit_Price,Total_Revenue,Payment_Status
1001,2025-01-03,"  marcus vance ",marcus.vance@acme.io,Hardware,Alpha Widget,5,30.00,150.00,Paid
1002,01/04/2025,Elena Rostova,elena@northstar.co,Software,Beta Analytics Suite,1,$500.00,500.00,Paid
1003,2025-01-05,David Okafor,david.okafor@kampalatech.ug,Consulting,Data Strategy Audit,1,1200.00,"$1,200 (approx)",Pending
1004,2025-01-06,"SARAH  JENKINS",sarah.j@retailflow.com,Hardware,Gamma Barcode Scanner,12,45.50,546.00,Paid
1001,2025-01-03,"  marcus vance ",marcus.vance@acme.io,Hardware,Alpha Widget,5,30.00,150.00,Paid
1005,2025-01-08,Priya Nair,,Software,Beta Analytics Suite,2,500.00,1000.00,Paid
1006,2025/01/09,Tomás Herrera,tomas@andeslogistics.pe,Consulting,SQL Pipeline Cleanup,1,1850.00,1850.00,Paid
1007,2025-01-10,"  liam o'connor ",liam.oconnor@dublinops.ie,Hardware,Alpha Widget,10,30.00,300.00,Refunded
1008,2025-01-12,Amina Nakato,amina.nakatogmail.com,Software,CRM Connector Add-on,3,199.00,597.00,Paid
1009,2025-01-14,Kenji Takahashi,kenji@kurodata.jp,Consulting,Executive KPI Workshop,1,2400.00,2400.00,Paid
1010,2025-01-15,Grace Mbabazi,grace@kampalafresh.ug,Hardware,Gamma Barcode Scanner,4,45.50,182.00,Paid
1011,2025-01-17,"  Daniel  Brooks ",dbrooks@midwestfreight.com,Hardware,Alpha Widget,8,30.00,240.00,Paid
1012,01-18-2025,Chloe Dubois,chloe@atelierlyon.fr,Software,Beta Analytics Suite,1,500.00,,Paid
1013,2025-01-20,Samuel Kiptoo,samuel@nairobihub.ke,Consulting,Power BI Retainer Setup,1,2500.00,2500.00,Paid
1014,2025-01-22,Hannah Lindqvist,hannah@nordicsupply.se,Hardware,Smart Inventory Tag,50,12.00,600.00,Paid
1015,2025-01-24,Carlos Mendoza,cmendoza@solaris.mx,Software,CRM Connector Add-on,2,199.00,398.00,Paid`;

export const SAAS_FINANCIAL_MODEL_CSV = `Month,New_Customers,Churned_Customers,Ending_Active_Customers,ARPU_USD,Monthly_Recurring_Revenue,COGS_USD,Marketing_Spend_USD,Payroll_OpEx_USD,Starting_Cash_USD
2025-01,18,3,115,120,13800,2760,4200,9500,85000
2025-02,21,4,132,120,15840,3168,4500,9500,82340
2025-03,24,4,152,125,19000,3800,5100,9500,81012
2025-04,20,6,166,125,20750,4150,5400,11200,81612
2025-05,28,5,189,125,23625,4725,5800,11200,81612
2025-06,32,5,216,130,28080,5616,6200,11200,83512
2025-07,29,7,238,130,30940,6188,6400,13500,88576
2025-08,35,6,267,130,34710,6942,6800,13500,93428
2025-09,40,8,299,135,40365,8073,7200,13500,100896
2025-10,42,7,334,135,45090,9018,7500,15200,112488
2025-11,48,9,373,135,50355,10071,8100,15200,125860
2025-12,55,8,420,140,58800,11760,8600,15200,142844`;

export const SQL_RELATIONAL_CUSTOMER_JOURNEY_CSV = `user_id,signup_date,acquisition_channel,country,order_id,order_date,product_sku,order_amount_usd,is_refunded
usr_101,2025-01-02,LinkedIn_Organic,US,ord_9001,2025-01-05,PBI-HUB-01,1500.00,false
usr_101,2025-01-02,LinkedIn_Organic,US,ord_9044,2025-02-14,RETAINER-MO,2500.00,false
usr_102,2025-01-04,Instagram_Ads,UK,,, ,0.00,false
usr_103,2025-01-07,LinkedIn_Ads,UG,ord_9012,2025-01-10,EXCEL-MVP-01,950.00,false
usr_104,2025-01-09,Google_Search,CA,ord_9018,2025-01-12,SQL-PIPE-02,2200.00,false
usr_104,2025-01-09,Google_Search,CA,ord_9059,2025-02-20,RETAINER-MO,2500.00,false
usr_105,2025-01-11,Instagram_Ads,US,ord_9023,2025-01-18,EXCEL-MVP-01,450.00,true
usr_106,2025-01-15,Referral,KE,ord_9031,2025-01-19,PBI-HUB-01,1800.00,false
usr_107,2025-01-18,LinkedIn_Ads,DE,ord_9038,2025-01-22,SQL-PIPE-02,3100.00,false
usr_108,2025-01-21,Google_Search,NG,,, ,0.00,false
usr_109,2025-01-23,LinkedIn_Organic,US,ord_9062,2025-02-02,PBI-HUB-01,1500.00,false
usr_110,2025-01-25,Referral,UG,ord_9070,2025-02-08,RETAINER-MO,2000.00,false`;

export const POWERBI_STAR_SCHEMA_FACT_CSV = `Transaction_ID,Order_Date,Product_Key,Customer_Key,Region_Key,Quantity,Unit_Price_USD,Discount_Pct,Gross_Revenue_USD,Unit_Cost_USD
TXN-5001,2025-01-04,101,2001,1,5,240.00,0.00,1200.00,110.00
TXN-5002,2025-01-06,102,2002,2,12,85.00,0.10,918.00,40.00
TXN-5003,2025-01-09,103,2003,3,2,1250.00,0.00,2500.00,420.00
TXN-5004,2025-01-14,101,2004,1,8,240.00,0.05,1824.00,110.00
TXN-5005,2025-01-19,104,2005,4,3,600.00,0.00,1800.00,210.00
TXN-5006,2025-02-03,102,2001,1,20,85.00,0.15,1445.00,40.00
TXN-5007,2025-02-11,103,2006,2,1,1250.00,0.00,1250.00,420.00
TXN-5008,2025-02-18,104,2007,3,4,600.00,0.10,2160.00,210.00
TXN-5009,2025-03-02,101,2002,2,15,240.00,0.10,3240.00,110.00
TXN-5010,2025-03-14,103,2008,4,3,1250.00,0.05,3562.50,420.00
TXN-5011,2025-03-22,102,2003,3,10,85.00,0.00,850.00,40.00
TXN-5012,2025-03-28,104,2004,1,6,600.00,0.15,3060.00,210.00`;

export const CONSULTING_DISCOVERY_AUDIT_CSV = `Lead_Company,Stakeholder_Role,Manual_Hours_Per_Week,Hourly_Blended_Cost_USD,Error_Rate_Monthly_Loss_USD,Annualized_Pain_USD,Recommended_Tier,Proposed_Fee_USD,Projected_Client_ROI_Ratio
Kampala Fresh Logistics,Operations Director,18,35,1400,49560,Silver - Automated BI Hub,6500,7.6x
Midwest Freight Co.,VP of Finance,24,65,2500,111120,Gold - End-to-End Pipeline + Retainer,12500,8.9x
Nairobi Retail Group,Head of E-Commerce,14,40,900,39920,Bronze - Excel MVP Cleanup,3500,11.4x
Nordic Supply AB,Supply Chain Lead,20,75,3200,116400,Gold - End-to-End Pipeline + Retainer,14000,8.3x`;

export const EXCEL_CHEAT_SHEET_MD = `# Excel Advanced Formulas & Cleanup Cheat Sheet
**Datalabs Analytics Academy — Phase 1 Reference**

## 1. Data Hygiene & Standardization
- \`=TRIM(PROPER(A2))\` — Strips leading/trailing/double spaces and fixes inconsistent casing (\`"  marcus vance "\` → \`"Marcus Vance"\`).
- \`=CLEAN(A2)\` — Removes non-printable characters imported from ERP/CRM exports.
- \`=DATEVALUE(SUBSTITUTE(A2,"/","-"))\` — Normalizes text dates before enforcing ISO-8601 (\`YYYY-MM-DD\`).
- \`=VALUE(SUBSTITUTE(SUBSTITUTE(A2,"$",""),",",""))\` — Converts text currency (\`"$1,200"\`) into true numeric values.

## 2. Modern Lookups (Replace Fragile VLOOKUP)
\`\`\`excel
=XLOOKUP(lookup_value, lookup_array, return_array, "Not Found", 0)
\`\`\`
- Survives column insertions/deletions.
- Searches left or right without counting column index numbers.
- Built-in 4th argument eliminates wrapping in \`IFERROR()\`.

### Bulletproof Two-Way Lookup (INDEX / MATCH)
\`\`\`excel
=INDEX(Orders[Unit_Price], MATCH(A2, Products[SKU], 0))
\`\`\`

## 3. Tiered Business Logic (IFS & SUMIFS)
\`\`\`excel
=IFS(
  B2>=10000, "Gold Partner",
  B2>=3000,  "Silver Partner",
  TRUE,      "Bronze Partner"
)
\`\`\`
\`\`\`excel
=SUMIFS(Orders[Revenue], Orders[Category], "Consulting", Orders[Status], "Paid")
\`\`\`

## 4. Consultant's Workbook Architecture Rules
1. Never mix raw data, calculations, and dashboard visuals on the same tab.
2. Color-code **blue font** for hardcoded inputs/assumptions and **black font** for formulas.
3. Convert raw ranges to structured Excel Tables (\`Ctrl+T\`) so formulas auto-expand when new rows arrive.
`;

export const SQL_CHEAT_SHEET_MD = `# SQL JOINs, Temporal Analysis & Window Functions Guide
**Datalabs Analytics Academy — Phase 2 Reference**

## 1. Preventing Fan-Out During JOINs
Always validate row counts before and after joining:
\`\`\`sql
SELECT
  u.acquisition_channel,
  COUNT(DISTINCT u.user_id) AS total_users,
  COUNT(DISTINCT CASE WHEN o.is_refunded = FALSE THEN o.order_id END) AS paid_orders,
  COALESCE(SUM(CASE WHEN o.is_refunded = FALSE THEN o.order_amount_usd END), 0) AS net_revenue
FROM users AS u
LEFT JOIN orders AS o
  ON u.user_id = o.user_id
GROUP BY u.acquisition_channel
ORDER BY net_revenue DESC;
\`\`\`
- Use **LEFT JOIN** when retention/zero-purchase users matter; **INNER JOIN** drops non-buyers silently.

## 2. Temporal Cohort & MoM Growth (DATE_TRUNC + LAG)
\`\`\`sql
WITH monthly_revenue AS (
  SELECT
    DATE_TRUNC('month', order_date)::date AS month_start,
    SUM(order_amount_usd) AS revenue
  FROM orders
  WHERE is_refunded = FALSE
  GROUP BY 1
)
SELECT
  month_start,
  revenue,
  LAG(revenue) OVER (ORDER BY month_start) AS prior_month_revenue,
  ROUND(
    (revenue - LAG(revenue) OVER (ORDER BY month_start))
    / NULLIF(LAG(revenue) OVER (ORDER BY month_start), 0) * 100,
    2
  ) AS mom_growth_pct
FROM monthly_revenue
ORDER BY month_start;
\`\`\`

## 3. First Purchase & Top-N Per Group (ROW_NUMBER / DENSE_RANK)
\`\`\`sql
WITH ranked_orders AS (
  SELECT
    user_id,
    order_id,
    order_date,
    order_amount_usd,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY order_date ASC) AS purchase_seq
  FROM orders
  WHERE is_refunded = FALSE
)
SELECT *
FROM ranked_orders
WHERE purchase_seq = 1;
\`\`\`

## 4. Production Reporting Views
- Prefix curated layers clearly: \`v_rpt_daily_kpis\`, \`dim_customers\`, \`fact_orders\`.
- Never point Power BI directly at raw transactional tables with unindexed JSON blobs.
`;

export const DAX_CHEAT_SHEET_MD = `# DAX Modeling & Time Intelligence Patterns
**Datalabs Analytics Academy — Phase 3 Reference**

## 1. Core Explicit Measures (Never Use Implicit Auto-Sum)
\`\`\`dax
Gross Revenue =
SUMX(
    FactSales,
    FactSales[Quantity] * FactSales[Unit_Price_USD] * (1 - FactSales[Discount_Pct])
)

Total Cost =
SUMX(
    FactSales,
    FactSales[Quantity] * FactSales[Unit_Cost_USD]
)

Gross Margin % =
DIVIDE([Gross Revenue] - [Total Cost], [Gross Revenue], 0)
\`\`\`
- Always use \`DIVIDE(num, den, 0)\` instead of \`/\` to avoid Infinity/NaN cards.

## 2. Dynamic Filter Overrides (CALCULATE + REMOVEFILTERS)
\`\`\`dax
Category Share % =
VAR CurrentRevenue = [Gross Revenue]
VAR AllProductsRevenue =
    CALCULATE(
        [Gross Revenue],
        REMOVEFILTERS(DimProduct[Category])
    )
RETURN
DIVIDE(CurrentRevenue, AllProductsRevenue, 0)
\`\`\`

## 3. Fair-Comparison Time Intelligence (Prevent Mid-Month False Alarms)
\`\`\`dax
Revenue YTD =
TOTALYTD([Gross Revenue], DimDate[Date])

Revenue Prior Year YTD (Fair Comparison) =
VAR LastSaleDate = MAX(FactSales[Order_Date])
RETURN
CALCULATE(
    [Revenue YTD],
    SAMEPERIODLASTYEAR(
        FILTER(
            VALUES(DimDate[Date]),
            DimDate[Date] <= LastSaleDate
        )
    )
)
\`\`\`

## 4. Dynamic Row Level Security (RLS)
\`\`\`dax
[Manager_Email] = USERPRINCIPALNAME()
\`\`\`
- Keep relationships **Single-direction** from Dimensions to Facts; disable **Auto Date/Time** in Power BI Options.
`;

export const VALUE_PROPOSAL_TEMPLATE_MD = `# High-Ticket Analytics Proposal & Retainer Playbook
**Datalabs Analytics Academy — Phase 4 Reference**

## 1. Discovery Call SPIN Script (15-Minute Diagnostic)
- **Situation:** "Walk me through how your team currently pulls Monday morning revenue and inventory numbers."
- **Problem:** "Where do spreadsheets break, conflict, or require manual copy-pasting?"
- **Implication (Quantify the Cash Bleed):** "Roughly how many hours per week does your team spend fixing that—and what decisions are delayed because the numbers aren't trusted?"
- **Need-Payoff:** "If every Monday at 8:00 AM your leadership had a single, automated dashboard with zero manual prep, what would that free your team to focus on?"

## 2. Cost of Inaction Calculator
> **Annualized Reporting Liability** = \`(Manual Hours/Week × 52 × Blended Hourly Cost) + (Estimated Monthly Reporting Errors × 12)\`
- Target investment price: **10%–15% of Annualized Liability** (7x–10x first-year ROI).

## 3. Three-Tier Value Proposal Structure
### Option 1 — Bronze: Data Foundation & Cleanup ($3,500 Fixed)
- Audit and standardize raw CSV/ERP exports via Power Query.
- Single automated Excel executive scorecard with locked formulas.
- **Outcome:** Eliminates manual formatting and formula errors within 14 days.

### Option 2 — Silver: Automated Power BI Hub ($7,500 Fixed — *Recommended*)
- Normalized Star Schema + SQL/Power Query ETL pipeline.
- 3-page interactive Power BI App (Executive Overview, Margin Diagnostics, Drillthrough Detail).
- Row Level Security + automated daily scheduled refresh.

### Option 3 — Gold: Enterprise BI + Data Partner Retainer ($12,500 Setup + $2,500/mo)
- Everything in Silver plus multi-source CRM/Stripe unification.
- Ongoing SLA monitoring, monthly executive strategy review, and up to 10 hrs/mo of new KPI/model evolution.

## 4. Scope Creep Guardrail (SOW Clause)
> *"This Statement of Work covers the specific data sources, KPIs, and report views listed in Section 2. Requests for additional data connectors or net-new business logic post-signoff will be scoped as an Addendum or fulfilled under the monthly Data Partner Retainer."*
`;

export function getDatasetForModule(moduleId: string): { filename: string; content: string } {
  if (moduleId === 'm_5') {
    return { filename: 'SaaS_Financial_Model_12M.csv', content: SAAS_FINANCIAL_MODEL_CSV };
  }
  if (['m_1', 'm_2', 'm_3', 'm_4', 'm_6'].includes(moduleId)) {
    return { filename: 'Messy_eCommerce_Operations.csv', content: MESSY_ECOMMERCE_CSV };
  }
  if (['m_7', 'm_8', 'm_9', 'm_10', 'm_11', 'm_12'].includes(moduleId)) {
    return { filename: 'SQL_Customer_Journey_Orders.csv', content: SQL_RELATIONAL_CUSTOMER_JOURNEY_CSV };
  }
  if (
    ['m_13', 'm_14', 'm_15', 'm_16', 'm_17', 'm_18'].includes(moduleId) ||
    moduleId.startsWith('m_pbi_')
  ) {
    return { filename: 'PowerBI_Star_Schema_FactSales.csv', content: POWERBI_STAR_SCHEMA_FACT_CSV };
  }
  return { filename: 'Consulting_Discovery_ROI_Audit.csv', content: CONSULTING_DISCOVERY_AUDIT_CSV };
}
