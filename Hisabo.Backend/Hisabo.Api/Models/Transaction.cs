using System.ComponentModel.DataAnnotations.Schema;

namespace Hisabo.Api.Models
{
    public class Transaction
    {
        public int TransactionId { get; set; }

        public int CustomerId { get; set; }

        public string ItemName { get; set; } = string.Empty;

        [Column(TypeName = "decimal(18,2)")]
        public decimal Amount { get; set; }

        public string Type { get; set; } = string.Empty;

        [Column(TypeName = "decimal(18,2)")]
        public decimal PaidAmount { get; set; } = 0;

        public DateTime? PaidDate { get; set; }

        public int? LinkedCreditTransactionId { get; set; }

        public string? UserId { get; set; }

        public DateTime TransactionDate { get; set; }
            = DateTime.UtcNow;
    }
}
