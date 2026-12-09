# NetSuite ↔ Salesforce Financial Integration (O2C)

[![NetSuite](https://img.shields.io/badge/ERP-Oracle%20NetSuite-blue.svg)](https://www.netsuite.com/)
[![Salesforce](https://img.shields.io/badge/CRM-Salesforce-00A1E0.svg)](https://www.salesforce.com/)
[![SuiteScript](https://img.shields.io/badge/SuiteScript-2.1-orange.svg)](#technology-stack)
[![Auth](https://img.shields.io/badge/Auth-OAuth%202.0-green.svg)](#authentication--configuration)

## Overview

This project implements a secure, scalable, and production-ready Order-to-Cash (O2C) integration between **Oracle NetSuite** and **Salesforce**, enabling real-time synchronization of financial transactions and customer-related financial visibility.

The solution establishes **NetSuite as the System of Record (SoR)** for financial transactions while **Salesforce acts as the Customer Visibility Platform**, providing Sales, Collection, Operations, and Management teams with immediate access to up-to-date financial information.

---

## Business Problem

Organizations operating **Salesforce** for CRM/customer engagement alongside **NetSuite** for Finance/ERP operations often face operational silos, resulting in:

* Lack of real-time visibility into invoice status.
* Limited view of payment collections and allocations.
* Heavy manual reconciliation efforts using spreadsheets.
* Delayed customer responses due to information bottlenecks.
* High dependency on Finance teams for routine transaction updates.
* Poor visibility into dispatch and logistics status.

---

## Solution Delivered

The integration automates the synchronization of financial, operational, and document artifacts from NetSuite directly into Salesforce.

### Supported Transactions

| Transaction / Artifact | Sync Status |
| :--- | :---: |
| **Invoice** | ✅ |
| **Customer Payment** | ✅ |
| **Credit Memo** | ✅ |
| **Deposit Application** | ✅ |
| **Journal Entry (TDS / Adjustment)** | ✅ |
| **Dispatch Details** | ✅ |
| **Invoice PDF (Digitally Signed)** | ✅ |
| **LR Copy Attachment** | ✅ |

---

## Business Benefits

### 1. Real-Time Financial Visibility
Sales and account teams gain instant visibility into:
* Invoice & Payment Status
* Outstanding Amounts & Customer Financial Exposure
* Dispatch & Logistics Status
* Credit Notes & Collection Information

### 2. Reduced Manual Effort
* Elimination of manual tracking spreadsheets.
* Significantly reduced reconciliation overhead.
* Automated end-to-end transaction synchronization.
* Decreased operational dependency on Finance teams.

### 3. Faster Collections
* Real-time payment allocation updates.
* Improved collection tracking and aging visibility.
* Streamlined, proactive customer follow-up processes.

---

## High-Level Architecture

The integration utilizes **OAuth 2.0** authentication and **REST APIs** for secure, decoupled communication between NetSuite and Salesforce.

```text
+--------------------+
|    Salesforce      |
|  Dispatch Details  |
|  Payment Objects   |
|  Customer View     |
+---------+----------+
          ^
          | REST API (JSON / Binary)
          |
+---------+----------+
| NetSuite Suitelet  |
| Integration Engine |
+---------+----------+
          ^
          | OAuth 2.0
          |
+---------+----------+
|    NetSuite ERP    |
| Financial Source   |
|    of Truth        |
+--------------------+
```

---

## Transaction Flows

### Invoice Flow
```text
Sales Order ──▶ Invoice Created ──▶ Generate Payload ──▶ Salesforce Invoice API ──▶ Dispatch Detail Updated ──▶ Sync Status Stored
```

### Payment Flow
```text
Customer Payment ──▶ Applied Invoice Validation ──▶ Payment Payload Creation ──▶ Salesforce Payment API ──▶ Payment Allocation Creation ──▶ Sync Response Stored
```

### Credit Memo Flow
```text
Credit Memo ──▶ Applied Invoice Validation ──▶ Credit Memo API ──▶ Salesforce Dispatch Detail Update
```

---

## Technical Components

### 1. User Event Script
* **File:** `rst_salesforce_UserEvent_script_for_button.txt`
* **Purpose:** 
  * Renders dynamic action buttons (**Sync**, **Retry Sync**, **Re-Sync**).
  * Displays real-time Integration Status on records.
  * Handles standardized PDF naming logic.
* **Supported Records:** Invoice, Customer Payment, Credit Memo, Deposit Application, Journal Entry.

### 2. Client Script
* **File:** `rst_salesforce__script_for_suitelet_function_call_ClientScript.txt`
* **Purpose:** 
  * Prompts user confirmation before triggering sync actions.
  * Invokes the backend Suitelet Integration Engine.
  * Handles UI feedback and user redirection post-execution.

### 3. Suitelet Integration Engine
* **File:** `rst_salesforce_Suitelet_script_Backend.txt`
* **Purpose:** 
  * Manages OAuth 2.0 token generation and authentication.
  * Constructs structured JSON payloads and handles binary PDF transfers.
  * Executes REST API calls to Salesforce endpoints.
  * Manages comprehensive error handling, logging, and record status tracking.

---

## Authentication & Configuration

The integration uses the **OAuth 2.0 Client Credentials Grant** flow. All sensitive parameters are stored securely via NetSuite Script Parameters (no hardcoded credentials).

| Parameter | Description |
| :--- | :--- |
| `Salesforce Client ID` | OAuth Connected App Client ID |
| `Salesforce Client Secret` | OAuth Connected App Client Secret |
| `OAuth Token URL` | Salesforce OAuth 2.0 Token Endpoint |
| `Invoice API URL` | Salesforce REST Endpoint for Invoices |
| `Payment API URL` | Salesforce REST Endpoint for Payments |
| `Credit Memo API URL` | Salesforce REST Endpoint for Credit Memos |
| `Integration Enable Flag` | Master switch to enable/disable synchronization |

---

## Salesforce Data Synchronized

<details>
<summary><b>Click to expand synchronized field mappings</b></summary>

### Invoice Information
* Invoice Number & Invoice Date
* Invoice Amount & Due Date
* Customer Details
* Product Category & Warehouse
* Dispatch Status
* Tax Details & TCS (Tax Collected at Source)

### Payment Information
* Payment Received & Payment Amount
* Payment Date & Payment Type
* Invoice Allocations

### Dispatch Information
* Transporter Name & LR (Lorry Receipt) Number
* Booking Location & Freight Charges
* Product & Quantity Details

</details>

---

## File Integration

### Supported Attachments
* **Digitally Signed Invoice:** `INV_<InvoiceNumber>_dsc.pdf`
* **LR Copy:** `INV_<InvoiceNumber>_LR_copy.pdf`

### Attachment Features
* Automatic file renaming to match naming conventions.
* Direct binary upload to Salesforce records.
* Re-upload and overwrite support.
* File format and payload size validation prior to transmission.

---

## UAT Coverage

The integration has been thoroughly validated across the following end-to-end business scenarios:

- [x] Invoice with Single Receipt
- [x] Invoice with Multiple Receipts
- [x] Receipt with Multiple Invoices
- [x] Invoice with Credit Memo
- [x] Deposit Application with Multiple Invoices
- [x] Invoice with Deposit Application
- [x] Invoice with Journal Entry
- [x] TDS (Tax Deducted at Source) Journal Scenarios
- [x] Credit Memo Adjustments
- [x] Credit Memo Refund Scenarios

---

## Security Controls & Error Handling

### Security Features
* **Authentication:** OAuth 2.0 Client Credentials Grant.
* **Access Control:** Role-based access restrictions on sync triggers and script parameters.
* **Governance:** Master Integration Enable/Disable toggle and controlled API access.
* **Auditability:** Complete transaction audit trails, API error logging, and built-in retry mechanisms.
* **Credential Safety:** Zero hardcoded credentials; managed entirely through NetSuite Script Parameters.

### Common Error Handling Matrix

| Error Code / Type | Description |
| :--- | :--- |
| `Sales Order Missing` | Required Sales Order mapping is missing on the transaction. |
| `Dispatch Detail Not Found` | Target Dispatch Detail record does not exist in Salesforce. |
| `Payment Type Missing` | Pre-sync validation failure due to missing payment method/type. |
| `Invoice Number Required` | Invoice mapping reference is missing on child transactions. |
| `OAuth Failure` | Authentication failed due to invalid credentials or endpoint issues. |

---

## Project Lifecycle

1. **Discovery:** Requirement gathering and O2C business process analysis.
2. **Design:** Cross-platform field mapping and REST API contract definition.
3. **Development:** SuiteScript 2.1 integration framework implementation.
4. **SIT (System Integration Testing):** API validation, authentication checks, and payload testing.
5. **UAT (User Acceptance Testing):** End-to-end business scenario validation with stakeholders.
6. **Deployment:** Production rollout and hypercare monitoring.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **ERP** | Oracle NetSuite |
| **CRM** | Salesforce |
| **Language** | SuiteScript 2.1 |
| **Authentication** | OAuth 2.0 |
| **APIs** | REST APIs |
| **Integration Layer** | NetSuite Suitelet |
| **Payload Format** | JSON |
| **Attachments** | PDF |

---

## Future Enhancements

* Real-time automated event-driven sync (eliminating manual button clicks where applicable).
* IRN (Invoice Reference Number) generation-based triggering for e-Invoicing compliance.
* Bulk historical data migration utility.
* Dedicated NetSuite integration monitoring dashboard.
* Automated email alert framework for critical sync failures.
* Middleware enablement and bi-directional (two-way) synchronization.

---

## Author

**Chandradeep Kumar Raj**  
*Project: NetSuite ↔ Salesforce Financial Integration*  

> Designed to provide a unified customer financial view across Salesforce and NetSuite while maintaining NetSuite as the authoritative financial source of truth.
