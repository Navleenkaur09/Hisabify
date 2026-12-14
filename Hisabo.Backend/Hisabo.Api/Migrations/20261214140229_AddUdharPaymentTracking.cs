using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Hisabo.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddUdharPaymentTracking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "LinkedCreditTransactionId",
                table: "Transactions",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "PaidAmount",
                table: "Transactions",
                type: "decimal(18,2)",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<DateTime>(
                name: "PaidDate",
                table: "Transactions",
                type: "datetime2",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LinkedCreditTransactionId",
                table: "Transactions");

            migrationBuilder.DropColumn(
                name: "PaidAmount",
                table: "Transactions");

            migrationBuilder.DropColumn(
                name: "PaidDate",
                table: "Transactions");
        }
    }
}
