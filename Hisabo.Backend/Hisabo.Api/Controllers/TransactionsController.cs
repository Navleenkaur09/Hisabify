using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Hisabo.Api.Data;
using Hisabo.Api.Models;

namespace Hisabo.Api.Controllers
{
    public class PayUdharRequest
    {
        public decimal? Amount { get; set; }
        public string? ItemName { get; set; }
    }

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
                        $"Payment cannot exceed outstanding balance of ₹{balance:0.00}.");

                if (transaction.LinkedCreditTransactionId.HasValue)
                {
                    var linkedCredit = await _context.Transactions.FirstOrDefaultAsync(t =>
                        t.TransactionId == transaction.LinkedCreditTransactionId.Value &&
                        t.CustomerId == transaction.CustomerId &&
                        t.UserId == userId &&
                        t.Type == "Credit");

                    if (linkedCredit == null)
                        return NotFound("Linked udhar transaction not found.");

                    var remaining = linkedCredit.Amount - linkedCredit.PaidAmount;
                    if (transaction.Amount > remaining)
                        return BadRequest(
                            $"Payment cannot exceed remaining udhar of ₹{remaining:0.00}.");

                    linkedCredit.PaidAmount += transaction.Amount;
                    linkedCredit.PaidDate = DateTime.UtcNow;
                }
            }
            else
            {
                transaction.LinkedCreditTransactionId = null;
            }

            transaction.TransactionId = 0;
            transaction.ItemName = transaction.ItemName.Trim();
            transaction.PaidAmount = 0;
            transaction.PaidDate = null;
            transaction.TransactionDate = DateTime.UtcNow;
            transaction.UserId = userId;

            _context.Transactions.Add(transaction);
            await _context.SaveChangesAsync();

            return StatusCode(201, transaction);
        }

        // POST: api/Transactions/1/pay
        [HttpPost("{id}/pay")]
        public async Task<IActionResult> PayUdhar(int id, [FromBody] PayUdharRequest? request)
        {
            var userId = GetUserId();

            var credit = await _context.Transactions
                .FirstOrDefaultAsync(t => t.TransactionId == id && t.UserId == userId);

            if (credit == null)
                return NotFound("Transaction not found.");

            if (credit.Type != "Credit")
                return BadRequest("Only Credit (Udhar) transactions can be settled with a payment.");

            var remaining = credit.Amount - credit.PaidAmount;
            if (remaining <= 0)
                return BadRequest("This udhar is already fully paid.");

            var payAmount = (request?.Amount is > 0) ? request.Amount.Value : remaining;

            if (payAmount > remaining)
                return BadRequest($"Payment cannot exceed remaining udhar of ₹{remaining:0.00}.");

            var totalCredit = await _context.Transactions
                .Where(t => t.CustomerId == credit.CustomerId &&
                            t.UserId == userId && t.Type == "Credit")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var totalPayments = await _context.Transactions
                .Where(t => t.CustomerId == credit.CustomerId &&
                            t.UserId == userId && t.Type == "Payment")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var balance = totalCredit - totalPayments;
            if (payAmount > balance)
                return BadRequest($"Payment cannot exceed outstanding customer balance of ₹{balance:0.00}.");

            var now = DateTime.UtcNow;
            var payment = new Transaction
            {
                CustomerId = credit.CustomerId,
                ItemName = string.IsNullOrWhiteSpace(request?.ItemName)
                    ? $"Payment for {credit.ItemName}"
                    : request.ItemName.Trim(),
                Amount = payAmount,
                Type = "Payment",
                PaidAmount = 0,
                PaidDate = null,
                LinkedCreditTransactionId = credit.TransactionId,
                TransactionDate = now,
                UserId = userId
            };

            credit.PaidAmount += payAmount;
            credit.PaidDate = now;

            _context.Transactions.Add(payment);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Udhar payment recorded successfully.",
                creditTransaction = credit,
                paymentTransaction = payment
            });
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

            if (transaction.Type == "Credit" && updatedTransaction.Type == "Credit")
            {
                if (updatedTransaction.Amount < transaction.PaidAmount)
                    return BadRequest(
                        $"Amount cannot be less than already paid amount of ₹{transaction.PaidAmount:0.00}.");

                if (transaction.CustomerId != updatedTransaction.CustomerId && transaction.PaidAmount > 0)
                    return BadRequest("Cannot change customer on an udhar that already has recorded payments.");
            }

            if (transaction.Type == "Credit" && updatedTransaction.Type == "Payment" && transaction.PaidAmount > 0)
                return BadRequest("Cannot change an udhar with recorded payments into a payment.");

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

            if (transaction.Type == "Payment" && transaction.LinkedCreditTransactionId.HasValue)
            {
                var linkedCredit = await _context.Transactions.FirstOrDefaultAsync(t =>
                    t.TransactionId == transaction.LinkedCreditTransactionId.Value &&
                    t.UserId == userId &&
                    t.Type == "Credit");

                if (linkedCredit != null)
                {
                    if (updatedTransaction.Type == "Payment" &&
                        updatedTransaction.CustomerId == linkedCredit.CustomerId)
                    {
                        var nextPaid = linkedCredit.PaidAmount - transaction.Amount + updatedTransaction.Amount;
                        if (nextPaid > linkedCredit.Amount)
                            return BadRequest(
                                $"Payment cannot exceed the linked udhar amount of ₹{linkedCredit.Amount:0.00}.");

                        linkedCredit.PaidAmount = Math.Max(0, nextPaid);
                        linkedCredit.PaidDate = linkedCredit.PaidAmount > 0 ? DateTime.UtcNow : null;
                    }
                    else
                    {
                        linkedCredit.PaidAmount = Math.Max(0, linkedCredit.PaidAmount - transaction.Amount);
                        if (linkedCredit.PaidAmount == 0)
                            linkedCredit.PaidDate = null;
                        transaction.LinkedCreditTransactionId = null;
                    }
                }
            }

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

            if (transaction.Type == "Payment" && transaction.LinkedCreditTransactionId.HasValue)
            {
                var linkedCredit = await _context.Transactions.FirstOrDefaultAsync(t =>
                    t.TransactionId == transaction.LinkedCreditTransactionId.Value &&
                    t.UserId == userId &&
                    t.Type == "Credit");

                if (linkedCredit != null)
                {
                    linkedCredit.PaidAmount = Math.Max(0, linkedCredit.PaidAmount - transaction.Amount);
                    if (linkedCredit.PaidAmount == 0)
                        linkedCredit.PaidDate = null;
                }
            }
            else if (transaction.Type == "Credit")
            {
                var childPayments = await _context.Transactions
                    .Where(t => t.LinkedCreditTransactionId == id && t.UserId == userId)
                    .ToListAsync();

                foreach (var p in childPayments)
                {
                    p.LinkedCreditTransactionId = null;
                }
            }

            _context.Transactions.Remove(transaction);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Transaction deleted successfully." });
        }
    }
}
