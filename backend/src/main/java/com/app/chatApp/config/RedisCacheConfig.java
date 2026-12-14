// package com.app.chatApp.config;

// import java.time.Duration;

// import org.springframework.cache.annotation.EnableCaching;
// import org.springframework.context.annotation.Bean;
// import org.springframework.context.annotation.Configuration;
// import org.springframework.data.redis.cache.RedisCacheConfiguration;
// import org.springframework.data.redis.cache.RedisCacheManager;
// import org.springframework.data.redis.connection.RedisConnectionFactory;
// import org.springframework.data.redis.core.RedisTemplate;
// import org.springframework.data.redis.serializer.RedisSerializationContext;
// import org.springframework.data.redis.serializer.RedisSerializer;
// import org.springframework.data.redis.serializer.StringRedisSerializer;

// @Configuration
// @EnableCaching 
// public class RedisCacheConfig {

//     @Bean
//     public RedisCacheManager cacheManager(RedisConnectionFactory connectionFactory) {
//         // String serializer for cache keys so keys don't get binary prefix junk in Redis
//         RedisCacheConfiguration config = RedisCacheConfiguration.defaultCacheConfig()
//                 .entryTtl(Duration.ofHours(1))
//                 .disableCachingNullValues()
//                 .serializeKeysWith(
//                         RedisSerializationContext.SerializationPair.fromSerializer(new StringRedisSerializer()))
//                 .serializeValuesWith(
//                         RedisSerializationContext.SerializationPair.fromSerializer(RedisSerializer.json()));

//         return RedisCacheManager.builder(connectionFactory)
//                 .cacheDefaults(config)
//                 .build();
//     }

//     @Bean
//     public RedisTemplate<String, Object> redisTemplate(RedisConnectionFactory connectionFactory) {
//         RedisTemplate<String, Object> template = new RedisTemplate<>();
//         template.setConnectionFactory(connectionFactory);

//         StringRedisSerializer stringSerializer = new StringRedisSerializer();
//         template.setKeySerializer(stringSerializer);
//         template.setHashKeySerializer(stringSerializer);

//         template.setValueSerializer(RedisSerializer.json());
//         template.setHashValueSerializer(RedisSerializer.json());

//         template.afterPropertiesSet();
//         return template;
//     }
// }
