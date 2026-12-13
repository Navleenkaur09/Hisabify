
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Hisabo.Api.Data;
using Hisabo.Api.Models;

namespace Hisabo.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TransactionsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public TransactionsController(ApplicationDbContext context)
        {
            _context = context;
        }

        private string GetUserId()
        {
            return User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        }

        // GET: api/Transactions
        [HttpGet]
        public async Task<IActionResult> GetTransactions()
        {
            var userId = GetUserId();

            var transactions = await _context.Transactions
                .Where(t => t.UserId == userId)
                .ToListAsync();

            return Ok(transactions);
        }

        // GET: api/Transactions/customer/1
        [HttpGet("customer/{customerId}")]
        public async Task<IActionResult> GetCustomerTransactions(int customerId)
        {
            var userId = GetUserId();

            var customerExists = await _context.Customers
                .AnyAsync(c => c.CustomerId == customerId && c.UserId == userId);

            if (!customerExists)
                return NotFound("Customer not found.");

            var result = await _context.Transactions
                .Where(t => t.CustomerId == customerId && t.UserId == userId)
                .ToListAsync();

            return Ok(result);
        }

        // POST: api/Transactions
        [HttpPost]
        public async Task<IActionResult> AddTransaction(Transaction transaction)
        {
            var userId = GetUserId();

            if (transaction.CustomerId <= 0 ||
                string.IsNullOrWhiteSpace(transaction.ItemName) ||
                transaction.Amount <= 0)
                return BadRequest("Please provide valid transaction details.");

            if (transaction.Type != "Credit" && transaction.Type != "Payment")
                return BadRequest("Type must be Credit or Payment.");

            var customerExists = await _context.Customers
                .AnyAsync(c => c.CustomerId == transaction.CustomerId &&
                               c.UserId == userId);

            if (!customerExists)
                return NotFound("Customer not found.");

            if (transaction.Type == "Payment")
            {
                var totalCredit = await _context.Transactions
                    .Where(t => t.CustomerId == transaction.CustomerId &&
                                t.UserId == userId && t.Type == "Credit")
                    .SumAsync(t => (decimal?)t.Amount) ?? 0;

                var totalPayments = await _context.Transactions
                    .Where(t => t.CustomerId == transaction.CustomerId &&
                                t.UserId == userId && t.Type == "Payment")
                    .SumAsync(t => (decimal?)t.Amount) ?? 0;

                decimal balance = totalCredit - totalPayments;

                if (transaction.Amount > balance)
                    return BadRequest(
                        $"Payment cannot exceed outstanding balance of ₹{balance}.");
            }

            transaction.TransactionId = 0;
            transaction.TransactionDate = DateTime.UtcNow;
            transaction.UserId = userId;

            _context.Transactions.Add(transaction);
            await _context.SaveChangesAsync();

            return StatusCode(201, transaction);
        }

        // GET: api/Transactions/customer/1/balance
        [HttpGet("customer/{customerId}/balance")]
        public async Task<IActionResult> GetCustomerBalance(int customerId)
        {
            var userId = GetUserId();

            var customerExists = await _context.Customers
                .AnyAsync(c => c.CustomerId == customerId &&
                               c.UserId == userId);

            if (!customerExists)
                return NotFound("Customer not found.");

            decimal totalCredit = await _context.Transactions
                .Where(t => t.CustomerId == customerId &&
                            t.UserId == userId && t.Type == "Credit")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            decimal totalPayments = await _context.Transactions
                .Where(t => t.CustomerId == customerId &&
                            t.UserId == userId && t.Type == "Payment")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            return Ok(new
            {
                CustomerId = customerId,
                TotalCredit = totalCredit,
                TotalPayments = totalPayments,
                OutstandingBalance = totalCredit - totalPayments
            });
        }

        // PUT: api/Transactions/1
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateTransaction(
            int id, Transaction updatedTransaction)
        {
            var userId = GetUserId();

            var transaction = await _context.Transactions
                .FirstOrDefaultAsync(t =>
                    t.TransactionId == id && t.UserId == userId);

            if (transaction == null)
                return NotFound("Transaction not found.");

            if (updatedTransaction.CustomerId <= 0 ||
                string.IsNullOrWhiteSpace(updatedTransaction.ItemName) ||
                updatedTransaction.Amount <= 0)
                return BadRequest("Please provide valid transaction details.");

            if (updatedTransaction.Type != "Credit" &&
                updatedTransaction.Type != "Payment")
                return BadRequest("Type must be Credit or Payment.");

            var customerExists = await _context.Customers
                .AnyAsync(c => c.CustomerId == updatedTransaction.CustomerId &&
                               c.UserId == userId);

            if (!customerExists)
                return NotFound("Customer not found.");

            var otherTransactions = _context.Transactions
                .Where(t => t.CustomerId == updatedTransaction.CustomerId &&
                            t.UserId == userId &&
                            t.TransactionId != id);

            var totalCredit = await otherTransactions
                .Where(t => t.Type == "Credit")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var totalPayments = await otherTransactions
                .Where(t => t.Type == "Payment")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            if (updatedTransaction.Type == "Credit")
                totalCredit += updatedTransaction.Amount;
            else
                totalPayments += updatedTransaction.Amount;

            if (totalPayments > totalCredit)
                return BadRequest("Payment cannot exceed outstanding balance.");

            transaction.CustomerId = updatedTransaction.CustomerId;
            transaction.ItemName = updatedTransaction.ItemName.Trim();
            transaction.Amount = updatedTransaction.Amount;
            transaction.Type = updatedTransaction.Type;

            await _context.SaveChangesAsync();

            return Ok(new { message = "Transaction updated successfully." });
        }

        // DELETE: api/Transactions/1
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTransaction(int id)
        {
            var userId = GetUserId();

            var transaction = await _context.Transactions
                .FirstOrDefaultAsync(t =>
                    t.TransactionId == id && t.UserId == userId);

            if (transaction == null)
                return NotFound("Transaction not found.");

            _context.Transactions.Remove(transaction);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Transaction deleted successfully." });
        }
    }
}
