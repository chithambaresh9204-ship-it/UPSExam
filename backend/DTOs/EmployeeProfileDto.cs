namespace EMS.API.DTOs
{
    public class EmployeeProfileDto
    {
        public int Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string MobileNumber { get; set; } = string.Empty;
        public string Designation { get; set; } = string.Empty;
        public string? ProfilePicUrl { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
