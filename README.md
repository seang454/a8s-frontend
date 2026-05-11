<div align="center">

<!-- Hero Section -->
<img src="./public/logo/a8s-logo.png" alt="A8S Platform" width="220" />

# 🚀 A8S Frontend

<p align="center">
  <strong>The autonomous platform experience</strong><br/>
  <sub>Create services · Provision databases · Operate workloads from one unified dashboard</sub>
</p>

<!-- Badges -->
<p align="center">
  <img src="https://img.shields.io/badge/status-production-00D9A3?style=for-the-badge&logoColor=white" alt="Production Status" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">
  <a href="https://autonomous-istad.com/" target="_blank">
    <img src="https://img.shields.io/badge/Live%20Preview-autonomous--istad.com-ff6b1a?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Preview" />
  </a>
</p>

---

</div>

<br/>

## ✨ What Is A8S Frontend?

<table>
<tr>
<td width="60%">

The **A8S frontend** is the main product interface of the Autonomous platform—a modern web application that transforms platform complexity into an elegant, guided experience.

**Unified Experience** — One interface for your entire platform journey:
- 🌐 Public marketing & brand presence
- 🔐 Secure authentication & session management  
- 📊 Internal workspace dashboard
- ⚡ Project creation workflows
- 🚀 Deployment & database operations

</td>
<td width="40%">

```mermaid
graph TD
    A[A8S Frontend] --> B[Marketing]
    A --> C[Auth]
    A --> D[Workspace]
    D --> E[Projects]
    D --> F[Deployments]
    D --> G[Databases]
    style A fill:#ff6b1a,color:#ffffff,stroke:#d85a12,stroke-width:2px
    style B fill:#fff4ec,color:#7a3a12,stroke:#f0c6a6
    style C fill:#fff4ec,color:#7a3a12,stroke:#f0c6a6
    style D fill:#4a3326,color:#ffffff,stroke:#7a5845,stroke-width:2px
    style E fill:#ffe7d6,color:#8b3f0a,stroke:#f4bb8b
    style F fill:#ffe7d6,color:#8b3f0a,stroke:#f4bb8b
    style G fill:#ffe7d6,color:#8b3f0a,stroke:#f4bb8b
```

</td>
</tr>
</table>

<br/>

## 🌟 Core Features

<details open>
<summary><b>🏗️ Guided Delivery Workflows</b></summary>

<br/>

> _A8S starts from workload type, repository source, and deployment intent instead of forcing every team into the same setup form._

<table>
<tr>
<td align="center" width="33%">
📦<br/>
<b>Monolithic</b><br/>
<sub>Repository import, build, release, and live project management</sub>
</td>
<td align="center" width="33%">
🔗<br/>
<b>Microservice</b><br/>
<sub>Service canvas, multi-repository composition, and deployment orchestration</sub>
</td>
<td align="center" width="33%">
🗄️<br/>
<b>Database</b><br/>
<sub>Engine selection, deployment mode, credentials, and runtime operations</sub>
</td>
</tr>
</table>

Each workflow has its own guided sequence, validation, and platform-aware defaults. Repository pages are also provider-aware, so GitHub and GitLab users land in the right import flow by default.

</details>

<details>
<summary><b>🖥️ Unified Workspace Operations</b></summary>

<br/>

```ascii
┌─────────────────────────────────────────────────────────┐
│  A8S WORKSPACE                                          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  📁 Projects       🚀 Deployments      📊 Monitoring    │
│  📝 Logs           🔔 Notifications    ⚙️  Settings     │
│  👤 Profile        🔐 Security         💾 Backups       │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

A8S keeps project delivery, deployment visibility, database operations, profile management, notifications, logs, and monitoring inside one responsive dashboard shell. The same workspace UI also carries the mobile drawer, shared sidebar navigation, mascot loading states, and route-aware session handling used across the product.

</details>

<details>
<summary><b>🗄️ Database Provisioning And Runtime Operations</b></summary>

<br/>

| Feature | Description |
|---------|-------------|
| 🎯 **Guided Setup** | Multi-step database provisioning with engine, version, sizing, credential, and review stages |
| 🧩 **Engine Coverage** | MongoDB, PostgreSQL, MySQL, Redis, Cassandra, Oracle Database, and Microsoft SQL Server |
| 🔌 **Connection Profiles** | Ready-to-use hostname, port, database, username, and password details in the workspace |
| 💻 **Built-in Console** | Browser-accessible database console entry point from the live deployment view |
| 💾 **Backup Lifecycle** | Manual backups, scheduled backups, history, restore, download, and cleanup actions |
| 🗃️ **Portable Backup Formats** | SQL-style dump archives where the engine supports them, native formats where it does not |

The current self-service UI actively provisions **single-instance database deployments**. At the same time, the product already includes a **cluster-oriented backend foundation** for HA-style database workflows, including dedicated `dbcluster` services, controllers, deployment records, and backup settings support.

</details>

<details>
<summary><b>🔐 Identity, Session, And Provider Awareness</b></summary>

<br/>

```typescript
Authentication Flow {
  ✓ Secure login workflows
  ✓ Session-aware redirects
  ✓ Provider-aware repository setup
  ✓ Profile & avatar management
  ✓ Cross-workspace session sync
}
```

The frontend combines Better Auth session handling with Keycloak-backed identity, session heartbeat checks, provider avatar fallback, and sign-in redirects when protected actions lose the upstream session.

</details>

<details>
<summary><b>🎨 Product-Focused Frontend Experience</b></summary>

<br/>

<table>
<tr>
<td width="50%">

**Design System**
- 📱 Responsive layouts
- 🎯 Consistent typography
- 🎨 Unified color tokens
- 🌍 Localized content support
- ⚡ Optimized loading states
- ✨ Polished feedback patterns
- 🧭 Shared marketing and dashboard navigation
- 📣 Toast-driven status feedback

</td>
<td width="50%">

**Technical Foundation**
- Next.js 16 App Router
- React 19
- TypeScript strict mode
- Tailwind CSS 4
- Redux Toolkit state flow
- Better Auth session handling

</td>
</tr>
</table>

</details>

<br/>

## 🛠️ Technology Stack

<div align="center">

| Layer | Technology | Purpose |
|:-----:|:-----------|:--------|
| **Framework** | Next.js 16 | React framework with App Router |
| **UI Library** | React 19 | Component-based architecture |
| **Language** | TypeScript 5 | Type-safe development |
| **Styling** | Tailwind CSS 4 | Utility-first styling system |
| **State** | Redux Toolkit | Workspace and app state management |
| **Auth** | Better Auth + Keycloak | Session and identity integration |
| **Icons** | Lucide React | Consistent UI iconography |
| **Feedback** | Sonner | Toast and status feedback |
| **Persistence** | better-sqlite3 | Local auth/session storage support |

</div>

<br/>

## 🔥 Quick Start

```bash
# Clone the repository
git clone https://github.com/your-org/a8s-frontend.git

# Navigate to project directory
cd a8s-frontend

# Install dependencies
npm install

# Create your local environment file
# then add the required auth and backend values manually

# Run development server
npm run dev
```

<div align="center">

**🎉 Your A8S frontend is now running at** [`http://localhost:3000`](http://localhost:3000)

</div>

<br/>

## 🖥️ System Architecture

```mermaid
graph TB
    Browser["Browser Client"] --> Root["Root Layout (`src/app/layout.tsx`)"]

    subgraph Frontend["A8S Frontend (Next.js App Router)"]
        Root --> Providers["AppProviders
Redux + Locale + Theme + SessionHeartbeat + Toaster"]

        Providers --> Marketing["Marketing Layout
Navbar + Footer + Public Pages"]
        Providers --> Dashboard["Dashboard Layout
requireSession + DashboardShell"]
        Providers --> Api["Next API Routes"]

        Marketing --> PublicPages["Home · About · Contact · Features"]
        Dashboard --> Workspace["Dashboard Pages
Projects · Deployments · Monitoring · Logs · Notifications · Profile · Settings"]
        Dashboard --> ProjectFlows["Project Flows
Monolith · Microservice · Database"]
        Dashboard --> DbViews["Database Views
Connection Profile · Console · Backups"]

        Api --> AuthRoutes["Auth Routes
`/api/auth/*`"]
        Api --> ProxyRoutes["Platform Proxy Routes
projects · deployments · profile · git integrations · jenkins · contact"]
    end

    AuthRoutes --> BetterAuth["Better Auth"]
    BetterAuth --> AuthStore["SQLite Auth Store
better-sqlite3"]
    BetterAuth --> Keycloak["Keycloak"]

    ProxyRoutes --> Backend["A8S Backend API"]
    ProxyRoutes --> Contact["SMTP Contact Sender"]

    classDef primary fill:#ff6b1a,color:#ffffff,stroke:#d85a12,stroke-width:2px
    classDef shell fill:#fff4ec,color:#7a3a12,stroke:#efc4a2,stroke-width:1.5px
    classDef dark fill:#4a3326,color:#ffffff,stroke:#7a5845,stroke-width:2px
    classDef accent fill:#ffe7d6,color:#8b3f0a,stroke:#f4bb8b,stroke-width:1.5px

    class Root,Api primary
    class Marketing,Workspace,ProjectFlows,DbViews,PublicPages,AuthRoutes,ProxyRoutes,Providers shell
    class Dashboard,Keycloak,Backend dark
    class BetterAuth,AuthStore,Contact accent
```

<br/>

## 💡 The Big Picture

<blockquote>
<p><strong>The A8S frontend is the user-facing layer of the Autonomous platform.</strong></p>

It helps teams:

- ⚡ **Create services faster** — Architecture-first workflows that understand your needs
- 🗄️ **Provision managed databases** — One-click setup with enterprise-grade reliability  
- 🔍 **Inspect runtime status** — Real-time monitoring and observability built-in
- 🎯 **Manage platform workflows** — All operations unified in one place

**The goal?** Turn platform complexity into a cleaner, more modern web experience that empowers teams to focus on building great products.
</blockquote>
