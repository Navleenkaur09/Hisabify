


using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Hisabo.Api.Data;
using Hisabo.Api.Models;

namespace Hisabo.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class CustomersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public CustomersController(ApplicationDbContext context)
        {
            _context = context;
        }

        private string GetUserId()
        {
            return User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        }

        // GET: api/Customers
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Customer>>> GetCustomers()
        {
            var userId = GetUserId();

            return await _context.Customers
                .Where(c => c.UserId == userId)
                .ToListAsync();
        }

        // GET: api/Customers/1
        [HttpGet("{id}")]
        public async Task<ActionResult<Customer>> GetCustomer(int id)
        {
            var userId = GetUserId();

            var customer = await _context.Customers
                .FirstOrDefaultAsync(c =>
                    c.CustomerId == id && c.UserId == userId);

            if (customer == null)
                return NotFound();

            return customer;
        }

        // POST: api/Customers
        [HttpPost]
        public async Task<ActionResult<Customer>> AddCustomer(Customer customer)
        {
            if (string.IsNullOrWhiteSpace(customer.Name) ||
                string.IsNullOrWhiteSpace(customer.Phone))
            {
                return BadRequest("Name and Phone are required.");
            }

            customer.CustomerId = 0;
            customer.Name = customer.Name.Trim();
            customer.Phone = customer.Phone.Trim();
            customer.Address = (customer.Address ?? string.Empty).Trim();
            customer.UserId = GetUserId();

            _context.Customers.Add(customer);
            await _context.SaveChangesAsync();

            return StatusCode(201, customer);
        }

        // PUT: api/Customers/1
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCustomer(
            int id, Customer updatedCustomer)
        {
            var userId = GetUserId();

            var customer = await _context.Customers
                .FirstOrDefaultAsync(c =>
                    c.CustomerId == id && c.UserId == userId);

            if (customer == null)
                return NotFound();

            if (string.IsNullOrWhiteSpace(updatedCustomer.Name) ||
                string.IsNullOrWhiteSpace(updatedCustomer.Phone))
            {
                return BadRequest("Name and Phone are required.");
            }

            customer.Name = updatedCustomer.Name.Trim();
            customer.Phone = updatedCustomer.Phone.Trim();
            customer.Address = (updatedCustomer.Address ?? string.Empty).Trim();

            await _context.SaveChangesAsync();

            return NoContent();
        }

        // DELETE: api/Customers/1
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCustomer(int id)
        {
            var userId = GetUserId();

            var customer = await _context.Customers
                .FirstOrDefaultAsync(c =>
                    c.CustomerId == id && c.UserId == userId);

            if (customer == null)
                return NotFound();

            _context.Customers.Remove(customer);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}
