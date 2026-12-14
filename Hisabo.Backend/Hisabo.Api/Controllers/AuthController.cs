using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace Hisabo.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<IdentityUser> _userManager;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AuthController> _logger;

        public AuthController(
            UserManager<IdentityUser> userManager,
            IConfiguration configuration,
            ILogger<AuthController> logger)
        {
            _userManager = userManager;
            _configuration = configuration;
            _logger = logger;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterRequest request)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(request.Email) ||
                    string.IsNullOrWhiteSpace(request.Password))
                {
                    return BadRequest("Email and password are required.");
                }

                var email = request.Email.Trim();
                var username = string.IsNullOrWhiteSpace(request.Username)
                    ? email
                    : request.Username.Trim();

                var user = new IdentityUser
                {
                    UserName = username,
                    Email = email
                };

                var result = await _userManager.CreateAsync(user, request.Password);

                if (!result.Succeeded)
                    return BadRequest(result.Errors);

                return Ok(new
                {
                    message = "Registration successful.",
                    username = user.UserName
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Registration failed.");
                return StatusCode(500, new
                {
                    message = "Unable to register because the database is unavailable or not migrated yet."
                });
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginRequest request)
        {
            try
            {
                var identifier = !string.IsNullOrWhiteSpace(request.Username)
                    ? request.Username.Trim()
                    : request.Email.Trim();

                if (string.IsNullOrWhiteSpace(identifier) ||
                    string.IsNullOrWhiteSpace(request.Password))
                {
                    return BadRequest("Username and password are required.");
                }

                var user = await _userManager.FindByNameAsync(identifier)
                    ?? await _userManager.FindByEmailAsync(identifier);

                if (user == null ||
                    !await _userManager.CheckPasswordAsync(user, request.Password))
                {
                    return Unauthorized("Invalid username or password.");
                }

                var claims = new[]
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id),
                    new Claim(ClaimTypes.Name, user.UserName ?? ""),
                    new Claim(ClaimTypes.Email, user.Email ?? "")
                };

                var key = new SymmetricSecurityKey(
                    Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!)
                );

                var credentials = new SigningCredentials(
                    key, SecurityAlgorithms.HmacSha256
                );

                var token = new JwtSecurityToken(
                    issuer: "HisaboApi",
                    audience: "HisaboClient",
                    claims: claims,
                    expires: DateTime.UtcNow.AddHours(24),
                    signingCredentials: credentials
                );

                return Ok(new
                {
                    token = new JwtSecurityTokenHandler().WriteToken(token),
                    email = user.Email,
                    username = user.UserName
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login failed.");
                return StatusCode(500, new
                {
                    message = "Unable to sign in because the database is unavailable or not migrated yet."
                });
            }
        }
    }

    public class RegisterRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class LoginRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }
}
