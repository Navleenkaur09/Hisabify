
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Hisabo.Api.Data;
using Hisabo.Api.Services;

namespace Hisabo.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class AIInsightsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly GeminiService _geminiService;

        public AIInsightsController(
            ApplicationDbContext context,
            GeminiService geminiService)
        {
            _context = context;
            _geminiService = geminiService;
        }

        private string GetUserId()
        {
            return User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        }

        // 1. Overall Business Summary
        [HttpGet("business-summary")]
        public async Task<IActionResult> GetBusinessSummary()
        {
            try
            {
                var userId = GetUserId();

                var totalCustomers = await _context.Customers
                    .CountAsync(c => c.UserId == userId);

                var userTransactions = _context.Transactions
                    .Where(t => t.UserId == userId);

                var totalCredit = await userTransactions
                    .Where(t => t.Type == "Credit")
                    .SumAsync(t => (decimal?)t.Amount) ?? 0;

                var totalPayments = await userTransactions
                    .Where(t => t.Type == "Payment")
                    .SumAsync(t => (decimal?)t.Amount) ?? 0;

                var outstandingBalance = totalCredit - totalPayments;

                var totalTransactions = await userTransactions.CountAsync();

                string prompt = $@"
You are Hisabo, an AI business assistant.

Analyze the following business data:

Total Customers: {totalCustomers}
Total Transactions: {totalTransactions}
Total Credit: ₹{totalCredit}
Total Payments: ₹{totalPayments}
Outstanding Balance: ₹{outstandingBalance}

Provide:
1. A short business performance summary.
2. Important observations about credit and payments.
3. Potential risks for the business.
4. Three practical recommendations.

Use simple English, headings and bullet points.
Do not invent information.
If the outstanding balance is negative, mention it clearly.
";

                var aiResponse =
                    await _geminiService.GenerateInsightAsync(prompt);

                return Ok(new
                {
                    totalCustomers,
                    totalTransactions,
                    totalCredit,
                    totalPayments,
                    outstandingBalance,
                    aiInsights = aiResponse
                });
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Unable to get a response from Gemini."
                });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "Unable to generate business insights."
                });
            }
        }

        // 2. Individual Customer AI Analysis
        [HttpGet("customer/{customerId}")]
        public async Task<IActionResult> GetCustomerInsights(int customerId)
        {
            try
            {
                var userId = GetUserId();

                var customer = await _context.Customers
                    .FirstOrDefaultAsync(c =>
                        c.CustomerId == customerId &&
                        c.UserId == userId);

                if (customer == null)
                {
                    return NotFound(new
                    {
                        message = "Customer not found."
                    });
                }

                var transactions = await _context.Transactions
                    .Where(t => t.CustomerId == customerId &&
                                t.UserId == userId)
                    .OrderByDescending(t => t.TransactionDate)
                    .ToListAsync();

                var totalCredit = transactions
                    .Where(t => t.Type == "Credit")
                    .Sum(t => t.Amount);

                var totalPayments = transactions
                    .Where(t => t.Type == "Payment")
                    .Sum(t => t.Amount);

                var outstandingBalance = totalCredit - totalPayments;

                var transactionDetails = string.Join("\n",
                    transactions.Select(t =>
                        $"{t.TransactionDate:dd-MM-yyyy}: {t.Type} - {t.ItemName} - ₹{t.Amount}"
                    ));

                string prompt = $@"
You are Hisabo, an AI business assistant.

Analyse this customer:

Customer Name: {customer.Name}
Total Transactions: {transactions.Count}
Total Credit: ₹{totalCredit}
Total Payments: ₹{totalPayments}
Outstanding Balance: ₹{outstandingBalance}

Transaction History:
{transactionDetails}

Provide:
1. Customer financial summary.
2. Credit and payment observations.
3. Potential collection risks.
4. Three practical recommendations.

Use simple English, headings and bullet points.
Do not invent payment behaviour.
Do not assume late payments without supporting dates or due dates.
Explain negative balances clearly.
";

                var aiResponse =
                    await _geminiService.GenerateInsightAsync(prompt);

                return Ok(new
                {
                    customerId = customer.CustomerId,
                    customerName = customer.Name,
                    totalTransactions = transactions.Count,
                    totalCredit,
                    totalPayments,
                    outstandingBalance,
                    aiInsights = aiResponse
                });
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Unable to get a response from Gemini."
                });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "Unable to generate customer insights."
                });
            }
        }

        // 3. All-Customer AI Analysis
        [HttpGet("all-customers")]
        public async Task<IActionResult> GetAllCustomerInsights()
        {
            try
            {
                var userId = GetUserId();

                var customers = await _context.Customers
                    .AsNoTracking()
                    .Where(c => c.UserId == userId)
                    .ToListAsync();

                var transactions = await _context.Transactions
                    .AsNoTracking()
                    .Where(t => t.UserId == userId)
                    .ToListAsync();

                var customerSummaries = customers.Select(customer =>
                {
                    var customerTransactions = transactions
                        .Where(t => t.CustomerId == customer.CustomerId)
                        .ToList();

                    var credit = customerTransactions
                        .Where(t => t.Type == "Credit")
                        .Sum(t => t.Amount);

                    var payments = customerTransactions
                        .Where(t => t.Type == "Payment")
                        .Sum(t => t.Amount);

                    return new
                    {
                        customer.CustomerId,
                        customer.Name,
                        TotalTransactions = customerTransactions.Count,
                        TotalCredit = credit,
                        TotalPayments = payments,
                        OutstandingBalance = credit - payments
                    };
                })
                .OrderByDescending(c => c.OutstandingBalance)
                .ToList();

                var customerData = string.Join("\n",
                    customerSummaries.Select(c =>
                        $"Customer: {c.Name}, " +
                        $"Transactions: {c.TotalTransactions}, " +
                        $"Credit: ₹{c.TotalCredit}, " +
                        $"Payments: ₹{c.TotalPayments}, " +
                        $"Outstanding: ₹{c.OutstandingBalance}"
                    ));

                var totalCredit = customerSummaries.Sum(c => c.TotalCredit);
                var totalPayments = customerSummaries.Sum(c => c.TotalPayments);
                var totalOutstanding = totalCredit - totalPayments;

                string prompt = $@"
You are Hisabo, an AI business assistant.

Analyse the financial data of all customers.

Total Customers: {customers.Count}
Total Credit: ₹{totalCredit}
Total Payments: ₹{totalPayments}
Overall Outstanding Balance: ₹{totalOutstanding}

Customer-wise Financial Data:
{customerData}

Provide:
1. Overall business financial summary.
2. Customers with the highest positive outstanding balances.
3. Customers with negative balances (possible advance payments).
4. Important credit and payment patterns.
5. Five practical recommendations for the business owner.

Use simple English, headings and bullet points.

Do not invent customer behaviour or payment delays.
Do not assume negative balances are definitely advance payments.
Prioritise customers based on positive outstanding balances.
If there are no positive outstanding balances, mention that.
";

                var aiResponse =
                    await _geminiService.GenerateInsightAsync(prompt);

                return Ok(new
                {
                    totalCustomers = customers.Count,
                    totalCredit,
                    totalPayments,
                    totalOutstanding,
                    customerSummaries,
                    aiInsights = aiResponse
                });
            }
            catch (HttpRequestException)
            {
                return StatusCode(502, new
                {
                    message = "Unable to get a response from Gemini."
                });
            }
            catch (Exception)
            {
                return StatusCode(500, new
                {
                    message = "Unable to generate all-customer insights."
                });
            }
        }
    }
}

