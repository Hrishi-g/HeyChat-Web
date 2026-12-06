package com.app.chatApp.dto;

import java.time.LocalDateTime;

public class ExceptionDto {

    private String httpStsCd;

    private String errorMsg;

    private LocalDateTime timeStamp;

    public ExceptionDto() {
        this.timeStamp = LocalDateTime.now();
    }

    public ExceptionDto(String httpStsCd, String errorMsg) {
        this.httpStsCd = httpStsCd;
        this.errorMsg = errorMsg;
        this.timeStamp = LocalDateTime.now();
    }

    public String getHttpStsCd() {
        return httpStsCd;
    }

    public void setHttpStsCd(String httpStsCd) {
        this.httpStsCd = httpStsCd;
    }

    public String getErrorMsg() {
        return errorMsg;
    }

    public void setErrorMsg(String errorMsg) {
        this.errorMsg = errorMsg;
    }

    public LocalDateTime getTimeStamp() {
        return timeStamp;
    }

    public void setTimeStamp(LocalDateTime timeStamp) {
        this.timeStamp = timeStamp;
    }
}
