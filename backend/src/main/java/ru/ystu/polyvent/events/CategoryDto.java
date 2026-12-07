package ru.ystu.polyvent.events;

public record CategoryDto(Long id, String slug, String name) {
    public static CategoryDto from(Category category) {
        return new CategoryDto(category.getId(), category.getSlug(), category.getName());
    }
}
