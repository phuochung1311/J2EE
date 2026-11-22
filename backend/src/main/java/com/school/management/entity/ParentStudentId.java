package com.school.management.entity;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serializable;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class ParentStudentId implements Serializable {

    @Column(name = "parent_id")
    private Integer parentId;

    @Column(name = "student_id")
    private Integer studentId;
}
