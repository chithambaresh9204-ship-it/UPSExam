using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using EMS.API.Data;
using EMS.API.DTOs;
using EMS.API.Models;

namespace EMS.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class EmployeeController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IWebHostEnvironment _env;

        public EmployeeController(AppDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        // POST api/employee/register  (Admin only)
        [HttpPost("register")]
        [Authorize(Roles = "Admin")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> Register([FromForm] RegisterEmployeeDto dto)
        {
            if (await _context.Users.AnyAsync(u => u.UsernameOrEmail == dto.Email))
                return Conflict(new { message = "An employee with this email already exists." });

            var allowedExt = new[] { ".jpg", ".jpeg", ".png" };
            var ext = Path.GetExtension(dto.ProfilePicture.FileName).ToLowerInvariant();
            if (!allowedExt.Contains(ext))
                return BadRequest(new { message = "Only .jpg, .jpeg, .png files are allowed." });

            var uploadsFolder = Path.Combine(_env.WebRootPath ?? "wwwroot", "uploads", "profiles");
            Directory.CreateDirectory(uploadsFolder);

            var fileName = $"{Guid.NewGuid()}{ext}";
            var filePath = Path.Combine(uploadsFolder, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await dto.ProfilePicture.CopyToAsync(stream);
            }

            var user = new User
            {
                FullName = dto.FullName,
                UsernameOrEmail = dto.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                MobileNumber = dto.MobileNumber,
                Designation = dto.Designation,
                ProfilePicUrl = $"/uploads/profiles/{fileName}",
                Role = "Employee",
                CreatedAt = DateTime.UtcNow
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return StatusCode(201, new { message = "Employee registered successfully.", employeeId = user.Id });
        }

        // GET api/employee/me  (Employee only)
        [HttpGet("me")]
        [Authorize(Roles = "Employee")]
        public async Task<IActionResult> GetMyProfile()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userIdClaim == null || !int.TryParse(userIdClaim, out int userId))
                return Unauthorized();

            var user = await _context.Users.FindAsync(userId);
            if (user == null) return NotFound();

            return Ok(ToProfileDto(user));
        }

        // GET api/employee  (Admin only - Employee Directory)
        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllEmployees()
        {
            var employees = await _context.Users
                .Where(u => u.Role == "Employee")
                .OrderByDescending(u => u.CreatedAt)
                .ToListAsync();

            return Ok(employees.Select(ToProfileDto));
        }

        // DELETE api/employee/{id}  (Admin only)
        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteEmployee(int id)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id && u.Role == "Employee");
            if (user == null)
                return NotFound(new { message = "Employee not found." });

            if (!string.IsNullOrWhiteSpace(user.ProfilePicUrl))
            {
                var relativePath = user.ProfilePicUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                var fullPath = Path.Combine(_env.WebRootPath ?? "wwwroot", relativePath);
                if (System.IO.File.Exists(fullPath))
                {
                    System.IO.File.Delete(fullPath);
                }
            }

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Employee removed successfully." });
        }

        private static EmployeeProfileDto ToProfileDto(User user) => new()
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.UsernameOrEmail,
            MobileNumber = user.MobileNumber ?? "",
            Designation = user.Designation ?? "",
            ProfilePicUrl = user.ProfilePicUrl,
            CreatedAt = user.CreatedAt
        };
    }
}
