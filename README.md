# INFNOVA Admin Dashboard – Frontend Internship Challenge

A production-grade, highly responsive Admin Applicant Management System built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, and **TanStack Query (React Query)**.

This application enables hiring managers and admins to seamlessly view, search, filter, paginate, and manage candidate application statuses in real-time.

---

## 🌟 Key Features & Highlights

### 🚀 Core Functionality
* **Authentication Guard:** Protected dashboard routes with token checking and smooth session invalidation.
* **Applicant Directory & Pagination:** Paginated tabular display showing candidate names, emails, Ethiopian phone numbers, application dates, and live status badges.
* **Interactive Profile & Status Management:** Modal dialog detailing individual applicant bios and allowing real-time status transitions (`Pending`, `Accepted`, `Rejected`).
* **Optimistic Data Handling:** Server-state management via TanStack Query ensuring cached views and fast updates without full-page reloads.

### 🔥 High-Impact Enhancements (Extra Points)
* **🔗 Linkable URL Parameter Sync:** Query parameters (`?search=...`, `?status=...`, `?page=...`) sync bi-directionally with the browser URL using Next.js `useSearchParams`, allowing shareable and bookmarkable dashboard views.
* **⚡ Debounced Search Input:** Search queries are debounced (300ms delay) to minimize redundant network calls while keeping typing smooth.
* **💀 Animated Table Skeletons:** Custom shimmer skeleton loaders during data fetch states instead of simple spinner icons for improved perceived performance.
* **🔔 Toast Notification System:** In-app floating toast alerts for immediate visual feedback on status updates and data exports.
* **📥 CSV Export Capability:** One-click CSV export functionality that parses active candidate records into downloadable `.csv` spreadsheets.
* **🔢 Deterministic Fallback Data:** Smart hash-based phone fallback generators ensure synthetic intern numbers stay static and consistent across state renders.

---

## ⚙️ Challenge Evaluator Controls

To facilitate easy testing of edge cases without manual network throttling or backend code edits, a **Demonstration Control Panel** is available directly on top of the dashboard:

1. **Simulate Slow Loading (`?delay=2000`):** Appends delay queries to API calls to demonstrate skeleton loading screens.
2. **Simulate API Error State (`?simulateError=true`):** Forces server response failures to showcase error boundary alerts and retry capabilities.

---

## 🛠️ Tech Stack & Architecture Decisions

| Technology | Purpose |
| :--- | :--- |
| **Next.js 14 (App Router)** | Framework providing React Server Components, client routing, and search parameter management. |
| **TypeScript** | Strict type safety across components, event handlers, and data transformations. |
| **TanStack Query v5** | Asynchronous state management, automatic query caching, and seamless mutation invalidation. |
| **Tailwind CSS** | Utility-first styling with responsive design layout. |
| **Lucide React** | Clean, accessible iconography. |

---

## 🚦 Getting Started Locally

### Prerequisites
* **Node.js** v18.0.0 or higher
* **npm**, **pnpm**, or **yarn**

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd <repository-directory>