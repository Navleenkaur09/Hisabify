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
                var email = request.Email.Trim();
                var username = request.Username.Trim();

                if ((string.IsNullOrWhiteSpace(email) && string.IsNullOrWhiteSpace(username)) ||
                    string.IsNullOrWhiteSpace(request.Password))
                {
                    return BadRequest("Username, email, and password are required.");
                }

                var user = !string.IsNullOrWhiteSpace(email)
                    ? await _userManager.FindByEmailAsync(email)
                    : await _userManager.FindByNameAsync(username);

                if (user == null ||
                    !await _userManager.CheckPasswordAsync(user, request.Password))
                {
                    return Unauthorized("Invalid email or password.");
                }

                var displayUsername = !string.IsNullOrWhiteSpace(username)
                    ? username
                    : (user.UserName ?? email);

                var claims = new[]
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id),
                    new Claim(ClaimTypes.Name, displayUsername),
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
                    username = displayUsername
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
