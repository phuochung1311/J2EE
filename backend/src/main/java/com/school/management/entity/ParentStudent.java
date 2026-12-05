package com.school.management.entity;

import jakarta.persistence.*;
import lombok.*;

/** Liên kết phụ huynh - học sinh (một phụ huynh có thể có nhiều con). */
@Entity
@Table(name = "parent_students")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ParentStudent {

    @EmbeddedId
    private ParentStudentId id;

    @MapsId("parentId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "parent_id")
    private User parent;

    @MapsId("studentId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private Student student;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private Relationship relationship = Relationship.GUARDIAN;
}
