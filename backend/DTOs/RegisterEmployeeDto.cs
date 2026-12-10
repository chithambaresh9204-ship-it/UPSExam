using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace EMS.API.DTOs
{
    public class RegisterEmployeeDto
    {
        [Required]
        public string FullName { get; set; } = string.Empty;

        [Required, EmailAddress]
        public string Email { get; set; } = string.Empty;

        [Required, MinLength(6)]
        public string Password { get; set; } = string.Empty;

        [Required]
        public string MobileNumber { get; set; } = string.Empty;

        [Required]
        public string Designation { get; set; } = string.Empty;

        [Required]
        public IFormFile ProfilePicture { get; set; } = null!;
    }
}
