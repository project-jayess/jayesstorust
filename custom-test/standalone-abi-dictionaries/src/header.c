#include "jayess.h"

void test_dictionary_header(void) {
    struct JayessArgument_6_update_0 input = {0};
    struct JayessStatus_update result = update(input);
    if (result.ok && result.value.present && result.value.value.length) {
        struct JayessOwnedBuffer key = result.value.value.data[0].item_0;
        (void)key;
    }
    jayess_free_status_update(result);
}
