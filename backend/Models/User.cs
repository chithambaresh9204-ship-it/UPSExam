using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EMS.API.Models
{
    public class User
    {
        [Key]
        public int Id { get; set; }

        [Required, MaxLength(100)]
        public string FullName { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string UsernameOrEmail { get; set; } = string.Empty; // "admin" or Employee Email

        [Required]
        public string PasswordHash { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? MobileNumber { get; set; }

        [MaxLength(100)]
        public string? Designation { get; set; }

        [MaxLength(500)]
        public string? ProfilePicUrl { get; set; }

        [Required, MaxLength(20)]
        public string Role { get; set; } = "Employee"; // "Admin" or "Employee"

        [Column(TypeName = "datetime2")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
