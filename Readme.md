# Hisabify – AI-Powered Digital Khata Management System

Hisabify is a full-stack digital Khata management application designed to help small businesses manage customer records, track credit and payment transactions, monitor outstanding balances, and generate AI-powered business insights.

It combines a modern Angular frontend with an ASP.NET Core Web API backend, SQL Server database, JWT authentication, and Google Gemini AI integration.

## 🚀 Key Features

- 🔐 **User Authentication:** Secure registration and login using JWT authentication.
- 📊 **Dashboard:** View total customers, outstanding balances, and recent transactions.
- 👥 **Customer Management:** Add, view, update, and delete customer records.
- 💳 **Transaction Management:** Record credit and payment transactions with editing and deletion.
- 📋 **Customer-wise History:** View transaction history and outstanding balances for individual customers.
- 🤖 **AI Business Insights:** Generate AI-powered summaries of business performance.
- 👤 **Customer AI Analysis:** Get AI-generated insights about individual customers.
- 📈 **All-Customer AI Analysis:** Analyze customer data collectively.
- 🔒 **Data Isolation:** Each user can access only their own customers and transactions.
- 📱 **Responsive UI:** Access the application through desktop and mobile screens.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular, TypeScript, HTML, CSS |
| Backend | ASP.NET Core Web API, C# |
| Database | Microsoft SQL Server |
| ORM | Entity Framework Core |
| Authentication | ASP.NET Core Identity, JWT |
| AI Integration | Google Gemini API |
| API Testing | Postman |
| Version Control | Git and GitHub |

## 📁 Project Structure

```text
Hisabify/
│
├── Hisabo.Backend/
│   └── Hisabo.Api/
│       ├── Controllers/
│       ├── Models/
│       ├── Services/
│       ├── data/
│       ├── Migrations/
│       ├── Program.cs
│       └── appsettings.json
│
├── hisabo-ui/
│   ├── src/
│   │   └── app/
│   │       ├── components/
│   │       ├── services/
│   │       ├── guards/
│   │       └── interceptors/
│   ├── package.json
│   └── angular.json
│
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

Install the following before running the application:

- .NET 10 SDK
- Node.js and npm
- Angular CLI
- Microsoft SQL Server Express
- SQL Server Management Studio (SSMS)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Navleenkaur09/Hisabify.git
cd Hisabify
```

### 2. Configure the Backend

Navigate to the backend project:

```bash
cd Hisabo.Backend/Hisabo.Api
```

Configure the SQL Server connection string in `appsettings.json` according to your local SQL Server setup.

The default development connection string uses SQL Server Express:

```text
Server=.\\SQLEXPRESS;Database=HisaboDB;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=true
```

Configure the required secrets using .NET User Secrets:

```bash
dotnet user-secrets init
dotnet user-secrets set "Jwt:Key" "YOUR_JWT_SECRET"
dotnet user-secrets set "Gemini:ApiKey" "YOUR_GEMINI_API_KEY"
```

Apply database migrations:

```bash
dotnet ef database update
```

Run the backend:

```bash
dotnet run
```

Backend API:

`http://localhost:5162`

### 3. Configure the Frontend

Open another terminal and navigate to the Angular project:

```bash
cd hisabo-ui
```

Install dependencies:

```bash
npm install
```

Start the Angular development server:

```bash
ng serve
```

Frontend URL:

`http://localhost:4200`

## 🤖 AI Integration

Hisabify integrates Google Gemini AI to provide business-related insights.

The application offers three AI analysis modules:

1. **Business Summary:** Understand overall business performance.
2. **Individual Customer Analysis:** Generate insights for a selected customer.
3. **All-Customer Analysis:** Analyze customer information collectively.

## 🔐 Security

- JWT-based authentication.
- Password hashing through ASP.NET Core Identity.
- Protected API endpoints.
- User-specific data filtering.
- API keys and JWT secrets stored using .NET User Secrets.

**Important:** Never upload API keys, passwords, JWT secrets, or other sensitive credentials to GitHub.

## 🔮 Future Improvements

- Cloud deployment.
- Advanced business analytics and reporting.
- Export customer statements.
- Improved financial reports.
- Additional AI-powered recommendations.

## 👨‍💻 Author

**Navleen Kaur**

