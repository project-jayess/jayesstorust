#include "jayess.h"

_Static_assert(sizeof(struct JayessArgument_11_emptyShapes_0) == sizeof(uint8_t), "empty array");
_Static_assert(sizeof(struct JayessArgument_11_emptyShapes_1) == sizeof(uint8_t), "empty record");

void check_header(void) {
    struct JayessReturn_relay ready = relay((struct JayessArgument_5_relay_0){1, {0}});
    uint8_t entry[] = {0};
    struct JayessOwnedNullSequence result = nulls((struct JayessNullSequenceView){entry, 1});
    notify(ready.value.item_0);
    jayess_free_null_sequence(result);
}
