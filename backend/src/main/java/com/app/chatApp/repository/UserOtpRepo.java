package com.app.chatApp.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.app.chatApp.vo.UserOtp;

public interface UserOtpRepo extends JpaRepository<UserOtp, String> {

    @Query("SELECT u FROM UserOtp u WHERE u.userId = :userId AND u.expireTime > :now")
    Optional<UserOtp> findActiveOtp(@Param("userId") String userId, @Param("now") LocalDateTime now);
}
