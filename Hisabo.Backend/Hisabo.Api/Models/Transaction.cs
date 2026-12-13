namespace Hisabo.Api.Models
{
    public class Transaction
    {
        public int TransactionId { get; set; }

        public int CustomerId { get; set; }

        public string ItemName { get; set; } = string.Empty;

        public decimal Amount { get; set; }

        public string Type { get; set; } = string.Empty;

        public string? UserId { get; set; }

        public DateTime TransactionDate { get; set; }
            = DateTime.UtcNow;
    }
}