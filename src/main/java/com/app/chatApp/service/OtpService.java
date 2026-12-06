package com.app.chatApp.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Optional;
import java.util.Random;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.app.chatApp.repository.UserOtpRepo;
import com.app.chatApp.vo.UserOtp;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class OtpService {

    public record OtpIssueResult(boolean active, long remainingSeconds, String otp) {}

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final UserOtpRepo userOtpRepo;
    private final EmailService emailService;

    @Value("${jwt.secret}")
    private String otpSecret;

    public OtpService(UserOtpRepo userOtpRepo, EmailService emailService) {
        this.userOtpRepo = userOtpRepo;
        this.emailService = emailService;
    }

    public OtpIssueResult issueOtp(String userId, String otpType, String email, String name, Object payload) {
        LocalDateTime now = LocalDateTime.now();
        Optional<UserOtp> existingOtpOpt = userOtpRepo.findById(userId);
        if (existingOtpOpt.isPresent()) {
            UserOtp existing = existingOtpOpt.get();
            if (existing.isSent() && existing.getExpireTime().isAfter(now)) {
                long remainingSeconds = Duration.between(now, existing.getExpireTime()).getSeconds();
                if (remainingSeconds > 0) {
                    return new OtpIssueResult(true, remainingSeconds, null);
                }
            }
        }

        String otpStr = String.valueOf(new Random().nextInt(900000) + 100000);

        UserOtp userOtp = existingOtpOpt.orElseGet(UserOtp::new);
        userOtp.setUserId(userId);
        userOtp.setOtp(hashOtp(userId, otpStr));
        userOtp.setSent(true);
        userOtp.setSendTime(now);
        userOtp.setExpireTime(now.plusMinutes(5));
        userOtp.setOtpType(otpType);

        if (payload != null) {
            try {
                userOtp.setSignupDataJson(objectMapper.writeValueAsString(payload));
            } catch (Exception e) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to process signup data");
            }
        } else {
            userOtp.setSignupDataJson(null);
        }

        userOtpRepo.save(userOtp);

        if ("signup".equalsIgnoreCase(otpType)) {
            emailService.sendSignupOTP(email, otpStr, name);
        } else {
            emailService.sendLoginOTP(email, otpStr, name);
        }

        return new OtpIssueResult(false, 300, otpStr);
    }

    public <T> T verifyAndConsume(String userId, String rawOtp, Class<T> payloadType) {
        Optional<UserOtp> otpOpt = userOtpRepo.findActiveOtp(userId, LocalDateTime.now());
        if (otpOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired OTP");
        }

        UserOtp userOtp = otpOpt.get();
        if (rawOtp == null || userOtp.getOtp() == null || !verifyOtpHash(userId, rawOtp, userOtp.getOtp())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired OTP");
        }

        userOtpRepo.deleteById(userId);

        if (payloadType == null) {
            return null;
        }

        try {
            T payload = userOtp.getSignupDataJson() != null
                    ? objectMapper.readValue(userOtp.getSignupDataJson(), payloadType)
                    : null;
            if (payload == null) {
                throw new ResponseStatusException(HttpStatus.GONE, "Signup session expired");
            }
            return payload;
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.GONE, "Signup session expired");
        }
    }

    private String hashOtp(String userId, String otp) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest((userId + ":" + otp + ":" + otpSecret).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    private boolean verifyOtpHash(String userId, String rawOtp, String storedHash) {
        String candidateHash = hashOtp(userId, rawOtp);
        return MessageDigest.isEqual(
                candidateHash.getBytes(StandardCharsets.UTF_8),
                storedHash.getBytes(StandardCharsets.UTF_8));
    }
}
