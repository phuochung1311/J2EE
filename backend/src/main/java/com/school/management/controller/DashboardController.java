package com.school.management.controller;

import com.school.management.dto.dashboard.AdminDashboardDto;
import com.school.management.dto.dashboard.TeacherDashboardDto;
import com.school.management.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/api/admin/dashboard")
    public AdminDashboardDto admin() {
        return dashboardService.admin();
    }

    @GetMapping("/api/teacher/dashboard")
    public TeacherDashboardDto teacher() {
        return dashboardService.teacher();
    }
}
