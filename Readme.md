# Hisabify – AI-Powered Digital Khata Management System

Hisabify is a full-stack digital Khata management application designed to help small businesses manage customer records, track credit and payment transactions, monitor outstanding balances, and generate AI-powered business insights.

It combines a modern Angular frontend with an ASP.NET Core Web API backend, SQL Server database, JWT authentication, Google Gemini AI integration, and Docker containerization.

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
- 🐳 **Docker Support:** Run the frontend and backend using Docker containers and Docker Compose.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular, TypeScript, HTML, CSS |
| Backend | ASP.NET Core Web API, C# |
| Database | Microsoft SQL Server |
| ORM | Entity Framework Core |
| Authentication | ASP.NET Core Identity, JWT |
| AI Integration | Google Gemini API |
| Containerization | Docker, Docker Compose |
| Web Server | Nginx |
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
│       ├── Dockerfile
│       ├── .dockerignore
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
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── nginx.conf
│   ├── package.json
│   └── angular.json
│
├── docker-compose.yml
├── .gitignore
└── Readme.md
```

## ⚙️ Getting Started – Local Development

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

## 🐳 Running with Docker

Hisabify also supports containerized execution using Docker and Docker Compose.

### Prerequisites

- Docker Desktop installed and running.
- SQL Server configured and accessible from Docker.
- Git installed.

### 1. Clone the Repository

```bash
git clone https://github.com/Navleenkaur09/Hisabify.git
cd Hisabify
```

### 2. Configure Environment Variables

Create a `.env` file in the project root directory.

Add the following variables:

```env
DB_PASSWORD=YOUR_SQL_PASSWORD
Jwt__Key=YOUR_JWT_SECRET
Gemini__ApiKey=YOUR_GEMINI_API_KEY
```

Replace the placeholder values with your own credentials.

**Important:** Never upload your `.env` file or private credentials to GitHub.

### 3. Configure SQL Server

The current Docker configuration connects the backend container to SQL Server running on the host machine.

For this setup:

- Enable SQL Server Mixed Mode Authentication.
- Enable TCP/IP connectivity.
- Configure SQL Server to listen on port `1433`.
- Create a SQL login with appropriate access to the `HisaboDB` database.

### 4. Build and Start the Containers

From the project root directory, run:

```bash
docker compose up -d --build
```

This command builds the frontend and backend Docker images and starts both containers.

### 5. Access the Application

| Component | URL |
|---|---|
| Frontend | http://localhost:4200 |
| Backend | http://localhost:5162 |

### 6. Docker Management Commands

Check running containers:

```bash
docker compose ps
```

View backend logs:

```bash
docker compose logs backend
```

View frontend logs:

```bash
docker compose logs frontend
```

Stop the application:

```bash
docker compose down
```

Rebuild and restart the application:

```bash
docker compose up -d --build
```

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
- API keys and JWT secrets stored using .NET User Secrets during local development.
- Docker environment variables used for container configuration.
- Sensitive configuration files excluded from version control.

**Important:** Never upload API keys, passwords, JWT secrets, or other sensitive credentials to GitHub.

## 🔮 Future Improvements

- Cloud deployment.
- Advanced business analytics and reporting.
- Export customer statements.
- Improved financial reports.
- Additional AI-powered recommendations.

## 👨‍💻 Author

**Navleen Kaur**

GitHub Repository: [Hisabify](https://github.com/Navleenkaur09/Hisabify)

