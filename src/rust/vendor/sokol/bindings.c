#define SOKOL_IMPL
#define SOKOL_DUMMY_BACKEND
#include "jayess_sokol_gfx.h"

int jayess_sg_setup(void) {
    sg_desc desc = {0};
    desc.environment.defaults.color_format = SG_PIXELFORMAT_RGBA8;
    desc.environment.defaults.depth_format = SG_PIXELFORMAT_NONE;
    desc.environment.defaults.sample_count = 1;
    sg_setup(&desc);
    return sg_isvalid();
}

int jayess_sg_backend_is_dummy(void) {
    return sg_query_backend() == SG_BACKEND_DUMMY;
}

uint32_t jayess_sg_make_buffer(uint32_t size) {
    sg_buffer_desc desc = {0};
    desc.size = size;
    desc.usage = SG_USAGE_DYNAMIC;
    return sg_make_buffer(&desc).id;
}

int jayess_sg_buffer_valid(uint32_t id) {
    sg_buffer buffer = {id};
    return sg_query_buffer_state(buffer) == SG_RESOURCESTATE_VALID;
}

void jayess_sg_destroy_buffer(uint32_t id) {
    sg_buffer buffer = {id};
    sg_destroy_buffer(buffer);
}

void jayess_sg_begin_pass(int width, int height) {
    sg_pass pass = {0};
    pass.swapchain.width = width;
    pass.swapchain.height = height;
    pass.swapchain.sample_count = 1;
    pass.swapchain.color_format = SG_PIXELFORMAT_RGBA8;
    pass.swapchain.depth_format = SG_PIXELFORMAT_NONE;
    sg_begin_pass(&pass);
}
